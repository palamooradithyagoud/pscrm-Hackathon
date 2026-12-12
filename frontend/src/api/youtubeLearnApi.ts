export type JeeSubjectFilter = 'All' | 'Physics' | 'Chemistry' | 'Mathematics';

export interface JeeLessonVideo {
  id: string;
  title: string;
  description: string;
  channelTitle: string;
  publishedAt: string;
  thumbnailUrl: string;
  durationSeconds: number;
  durationLabel: string;
  viewCount: number;
  subjectTag: Exclude<JeeSubjectFilter, 'All'> | 'JEE Main';
  embedUrl: string;
  youtubeUrl: string;
}

export interface JeeLessonSearchResult {
  items: JeeLessonVideo[];
  effectiveQuery: string;
  blockedReason?: string;
}

const YOUTUBE_SEARCH_ENDPOINT = 'https://www.googleapis.com/youtube/v3/search';
const YOUTUBE_VIDEOS_ENDPOINT = 'https://www.googleapis.com/youtube/v3/videos';

const OFF_TOPIC_PATTERN =
  /\b(movie|movies|trailer|song|songs|music|remix|lyrics|comedy|prank|roast|meme|gaming|pubg|bgmi|free\s*fire|gta|valorant|minecraft|cricket|ipl|football|highlights|vlog|vlogs|cooking|recipe|news|politics|astrology|horoscope|celebrity|gossip|tiktok|serial|episode)\b/i;

const NON_JEE_EXAM_PATTERN =
  /\b(neet|upsc|ias|ips|gate|cat\s*exam|ssc|cgl|chsl|ibps|banking|clat|cuet\s*ug|class\s*[6-9]\b|class\s*10\b|b\.?sc|b\.?tech\s*sem)\b/i;

const POSITIVE_JEE_PATTERN =
  /\b(jee\s*mains?|iit[\s-]?jee|jee\s*20\d{2}|jee|nta\s*abhyas|pyq|eduniti|mathongo|physics\s*wallah|pw\s*jee|jee\s*wallah|mohit\s*tyagi|physics\s*galaxy|competishun|vora\s*classes|vedantu\s*jee|unacademy\s*jee|jee\s*nexus|allen\s*jee|resonance)\b/i;

const cache = new Map<string, JeeLessonSearchResult>();

function decodeHtmlEntities(input: string): string {
  if (!input) return '';
  return input
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

export function parseIsoDurationSeconds(iso: string): number {
  const match = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!match) return 0;
  const h = Number(match[1] || 0);
  const m = Number(match[2] || 0);
  const s = Number(match[3] || 0);
  return h * 3600 + m * 60 + s;
}

export function formatDurationLabel(totalSeconds: number): string {
  if (!totalSeconds || totalSeconds <= 0) return 'Lesson';
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatViewCount(count: number): string {
  if (!count || count <= 0) return '';
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M views`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(count >= 100_000 ? 0 : 1)}K views`;
  return `${count} views`;
}

function detectSubjectTag(
  text: string,
  requestedSubject: JeeSubjectFilter,
): Exclude<JeeSubjectFilter, 'All'> | 'JEE Main' {
  if (requestedSubject !== 'All') return requestedSubject;
  const lower = text.toLowerCase();
  if (/(physics|kinematics|electrostatic|magnet|optics|mechanics|rotational|gravitation|semiconductor|capacitor|current electricity|thermodynamics)/i.test(lower)) {
    return 'Physics';
  }
  if (/(chemistry|organic|inorganic|bonding|equilibrium|electrochemistry|coordination|aldehyde|alkane|periodic|solutions|molality|kinetics)/i.test(lower)) {
    return 'Chemistry';
  }
  if (/(math|calculus|integr|differenti|matrix|matrices|determinant|vector|conic|parabola|hyperbola|ellipse|probability|binomial|complex number|trigonometry|function|limit)/i.test(lower)) {
    return 'Mathematics';
  }
  return 'JEE Main';
}

export function buildJeeMainSearchQuery(rawQuery: string, subject: JeeSubjectFilter): string {
  const cleaned = rawQuery.trim().replace(/\s+/g, ' ');
  const subjectPart = subject === 'All' ? '' : ` ${subject}`;
  if (!cleaned) {
    if (subject === 'All') {
      return 'JEE Main Physics Chemistry Mathematics one shot lecture';
    }
    return `JEE Main ${subject} important chapters one shot lecture`;
  }
  const hasJee = /\bjee\b/i.test(cleaned);
  const prefix = hasJee ? '' : 'JEE Main ';
  return `${prefix}${cleaned}${subjectPart} lecture`;
}

function isStrictlyJeeMainVideo(title: string, description: string, channelTitle: string, durationSeconds: number): boolean {
  if (durationSeconds > 0 && durationSeconds < 90) {
    return false;
  }
  const combined = `${title}\n${channelTitle}\n${description}`;
  if (OFF_TOPIC_PATTERN.test(title) || OFF_TOPIC_PATTERN.test(channelTitle)) {
    return false;
  }
  if (NON_JEE_EXAM_PATTERN.test(title) && !/\bjee\b/i.test(title)) {
    return false;
  }
  return POSITIVE_JEE_PATTERN.test(combined);
}

interface SearchApiItem {
  id?: { videoId?: string };
}

interface VideoApiItem {
  id: string;
  snippet?: {
    title?: string;
    description?: string;
    channelTitle?: string;
    publishedAt?: string;
    thumbnails?: {
      high?: { url?: string };
      medium?: { url?: string };
      default?: { url?: string };
    };
  };
  contentDetails?: {
    duration?: string;
  };
  statistics?: {
    viewCount?: string;
  };
}

export async function searchJeeMainLessons(options: {
  query: string;
  subject: JeeSubjectFilter;
}): Promise<JeeLessonSearchResult> {
  const apiKey = (import.meta.env.VITE_YOUTUBE_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error('VITE_YOUTUBE_API_KEY is not configured in frontend/.env.');
  }

  const trimmedQuery = options.query.trim();
  if (trimmedQuery && OFF_TOPIC_PATTERN.test(trimmedQuery) && !/\bjee\b/i.test(trimmedQuery)) {
    return {
      items: [],
      effectiveQuery: trimmedQuery,
      blockedReason:
        'Only JEE Main Physics, Chemistry, and Mathematics lessons can be searched here.',
    };
  }

  const effectiveQuery = buildJeeMainSearchQuery(trimmedQuery, options.subject);
  const cacheKey = `${options.subject}::${effectiveQuery.toLowerCase()}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const searchParams = new URLSearchParams({
    part: 'id',
    q: effectiveQuery,
    type: 'video',
    videoEmbeddable: 'true',
    safeSearch: 'strict',
    relevanceLanguage: 'en',
    regionCode: 'IN',
    maxResults: '18',
    key: apiKey,
  });

  const searchRes = await fetch(`${YOUTUBE_SEARCH_ENDPOINT}?${searchParams.toString()}`);
  const searchJson = (await searchRes.json().catch(() => ({}))) as {
    items?: SearchApiItem[];
    error?: { message?: string };
  };
  if (!searchRes.ok) {
    throw new Error(searchJson.error?.message || `YouTube search failed (${searchRes.status}).`);
  }

  const videoIds = Array.from(
    new Set(
      (searchJson.items || [])
        .map((item) => item.id?.videoId)
        .filter((id): id is string => Boolean(id)),
    ),
  );

  if (videoIds.length === 0) {
    const empty: JeeLessonSearchResult = { items: [], effectiveQuery };
    cache.set(cacheKey, empty);
    return empty;
  }

  const videoParams = new URLSearchParams({
    part: 'snippet,contentDetails,statistics',
    id: videoIds.join(','),
    key: apiKey,
  });
  const videosRes = await fetch(`${YOUTUBE_VIDEOS_ENDPOINT}?${videoParams.toString()}`);
  const videosJson = (await videosRes.json().catch(() => ({}))) as {
    items?: VideoApiItem[];
    error?: { message?: string };
  };
  if (!videosRes.ok) {
    throw new Error(videosJson.error?.message || `YouTube video lookup failed (${videosRes.status}).`);
  }

  const normalizedTerms = trimmedQuery
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length >= 3);

  const parsed: Array<JeeLessonVideo & { score: number }> = [];
  for (const item of videosJson.items || []) {
    const title = decodeHtmlEntities(item.snippet?.title || '');
    const description = decodeHtmlEntities(item.snippet?.description || '');
    const channelTitle = decodeHtmlEntities(item.snippet?.channelTitle || '');
    const durationSeconds = parseIsoDurationSeconds(item.contentDetails?.duration || '');

    if (!isStrictlyJeeMainVideo(title, description, channelTitle, durationSeconds)) {
      continue;
    }

    const titleLower = title.toLowerCase();
    let score = 0;
    if (/jee\s*mains?/i.test(titleLower)) score += 6;
    else if (/\bjee\b/i.test(titleLower)) score += 3;
    for (const term of normalizedTerms) {
      if (titleLower.includes(term)) score += 2;
    }

    const thumb =
      item.snippet?.thumbnails?.high?.url ||
      item.snippet?.thumbnails?.medium?.url ||
      item.snippet?.thumbnails?.default?.url ||
      `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg`;

    parsed.push({
      id: item.id,
      title,
      description,
      channelTitle,
      publishedAt: item.snippet?.publishedAt || '',
      thumbnailUrl: thumb,
      durationSeconds,
      durationLabel: formatDurationLabel(durationSeconds),
      viewCount: Number(item.statistics?.viewCount || 0),
      subjectTag: detectSubjectTag(`${title} ${description}`, options.subject),
      embedUrl: `https://www.youtube.com/embed/${item.id}?autoplay=1&rel=0`,
      youtubeUrl: `https://www.youtube.com/watch?v=${item.id}`,
      score,
    });
  }

  parsed.sort((a, b) => b.score - a.score || b.viewCount - a.viewCount);

  const result: JeeLessonSearchResult = {
    items: parsed.map(({ score: _score, ...video }) => video),
    effectiveQuery,
  };
  cache.set(cacheKey, result);
  return result;
}
