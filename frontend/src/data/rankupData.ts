export interface NavLinkItem {
  label: string;
  href: string;
  num: string;
}

export interface CourseItem {
  id: string;
  slug: string;
  title: string;
  category: string;
  subtitleTag: string;
  description: string;
  badge: string;
  highlights: [string, string];
  featureNumber: string;
  image: string;
  canvasBg: string;
}

export interface FeatureItem {
  variant: 'chat' | 'clock' | 'blocks' | 'chart';
  tag: string;
  title: string;
  text: string;
}

export interface CategoryItem {
  variant: 'burst' | 'asterisk' | 'orbit' | 'sun';
  title: string;
  skills: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface PartnerLogoItem {
  name: string;
  logoUrl: string;
  fontWeight: number;
}

export const NAV_LINKS: NavLinkItem[] = [
  { label: 'Home', href: '#top', num: '{ 01 }' },
  { label: 'About', href: '#why', num: '{ 02 }' },
  { label: 'Features', href: '#featured', num: '{ 03 }' },
  { label: 'Contact', href: '#newsletter', num: '{ 04 }' },
];

export const HERO_DATA = {
  eyebrow: 'Your future, your way',
  headlinePrimary: 'India’s first',
  headlineAccent: 'personalized practicing platform',
  primaryCta: 'Explore Features',
  secondaryCta: 'How It Works',
  description:
    'Crack JEE, NEET, CETs, NDA, and SSC with adaptive mock tests, smart error tracking, and personalized daily practice tailored to your target rank.',
  photoUrl:
    'https://framerusercontent.com/images/QG7c5ASqRlyvDSv7YPkF86Uf3UE.jpg?width=2000&height=1333',
  openHighlight: {
    title: 'Learn and Practice on Your Own',
    subtitle: 'Practice topic-by-topic with smart adaptive tests at your own pace.',
    examLogos: [
      { name: 'JEE Main', logoUrl: '/exam-logos/nta-gov.png' },
      { name: 'JEE Advanced', logoUrl: '/exam-logos/jee-advanced-emblem.png' },
      { name: 'NEET', logoUrl: '/exam-logos/neet-nmc.png' },
      { name: 'NDA', logoUrl: '/exam-logos/nda.svg' },
    ],
  },
  featureHighlights: [
    {
      title: 'Active Roadmaps',
      subtitle: 'Step-by-step exam milestones',
    },
    {
      title: 'Expert Courses of the Domain',
      subtitle: 'Focused subject mastery',
    },
    {
      title: 'Scroll and Learn',
      subtitle: 'Quick visual concept cards',
    },
  ],
};

export const TRUSTED_BY_DATA = {
  title: 'Learning that moves you forward.',
  subtitle:
    'Join a growing community of curious minds, ambitious professionals, and lifelong learners.',
  logos: [
    { name: 'JEE Main', logoUrl: '/exam-logos/nta-gov.png', fontWeight: 600 },
    { name: 'JEE Advanced', logoUrl: '/exam-logos/jee-advanced-emblem.png', fontWeight: 700 },
    { name: 'NEET', logoUrl: '/exam-logos/neet-nmc.png', fontWeight: 600 },
    { name: 'AP EAPCET', logoUrl: '/exam-logos/ap-eapcet-clean.png', fontWeight: 600 },
    { name: 'TG EAPCET', logoUrl: '/exam-logos/tg-eapcet-clean.png', fontWeight: 600 },
    { name: 'SSC CGL', logoUrl: '/exam-logos/ssc-cgl.png', fontWeight: 600 },
    { name: 'MHT CET', logoUrl: '/exam-logos/mht-cet.png', fontWeight: 600 },
    { name: 'NDA', logoUrl: '/exam-logos/nda.svg', fontWeight: 700 },
    { name: 'KCET', logoUrl: '/exam-logos/kea-official.png', fontWeight: 600 },
    { name: 'WBJEE', logoUrl: '/exam-logos/wbjee.svg', fontWeight: 600 },
    { name: 'VITEEE', logoUrl: '/exam-logos/viteee.svg', fontWeight: 700 },
    { name: 'AIT', logoUrl: '/exam-logos/ait.svg', fontWeight: 600 },
    { name: 'BITSAT', logoUrl: '/exam-logos/bitsat.svg', fontWeight: 700 },
  ] as PartnerLogoItem[],
};

export const WHY_LEROVA_DATA = {
  sectionLabel: 'The RankUp difference',
  leadHeading: 'More Than Learning. A Step Toward Your Future. ',
  mutedHeading:
    'Great learning should fit your life, support your goals, and help you make meaningful progress. RankUp brings everything together in one place.',
  ctaLabel: 'Learn more',
  features: [
    {
      variant: 'chat',
      tag: '{ resources }',
      title: 'Learning From High-Quality Resources',
      text: 'Study curated notes, trusted references, and structured exam lessons built around concepts that truly matter.',
    },
    {
      variant: 'blocks',
      tag: '{ practice }',
      title: 'Practice From High-Quality Resources',
      text: 'Solve exam-grade problems, targeted drills, and high-yield question sets to sharpen speed and accuracy.',
    },
    {
      variant: 'clock',
      tag: '{ scroll & learn }',
      title: 'Scroll and Learn',
      text: 'Review key formulas, visual breakdowns, and bite-sized concepts in a smooth, focused scroll whenever you have a minute.',
    },
    {
      variant: 'chart',
      tag: '{ progress }',
      title: 'Progress',
      text: 'Build confidence, track your accuracy trends, and keep moving steadily toward your target exam rank.',
    },
  ] as FeatureItem[],
};

export const CATEGORIES_DATA = {
  eyebrow: 'Find your direction',
  leadHeading: 'Choose Your Target Exam Track. ',
  mutedHeading:
    'From national engineering and medical entrances to state CETs, defence, and government exams — follow personalized roadmaps built for your rank.',
  items: [
    {
      variant: 'orbit',
      title: 'Engineering Entrances',
      skills: 'JEE Main, JEE Advanced, BITSAT, VITEEE, AIT',
    },
    {
      variant: 'burst',
      title: 'State Engineering CETs',
      skills: 'AP EAPCET, TG EAPCET, MHT CET, KCET, WBJEE',
    },
    {
      variant: 'sun',
      title: 'Medical Entrance',
      skills: 'NEET UG, NCERT Biology, Physics, Chemistry',
    },
    {
      variant: 'asterisk',
      title: 'Defence & Govt Exams',
      skills: 'NDA, SSC CGL, Quant, Reasoning, GS',
    },
  ] as CategoryItem[],
  pillLabel: 'Explore Track',
};

export const FEATURED_COURSES_DATA = {
  eyebrow: 'Everything inside RankUp',
  heading: 'Built for Every Stage of Prep.',
  subtitle:
    'Six focused tools designed to help you learn deeply, practice daily, save tricky doubts, and stay exam-ready.',
  ctaLabel: 'Explore All Features',
  courses: [
    {
      id: 'm1WdsvVBg',
      slug: 'learning',
      title: 'Deep Concept Learning',
      category: '01 · Learning',
      subtitleTag: 'High-Quality Resources',
      description:
        'Master core JEE, NEET, and competitive exam topics with clear visual notes, curated guides, and crisp concept breakdowns.',
      badge: 'Learning',
      highlights: ['Curated Notes', 'Scroll Lessons'],
      featureNumber: '01',
      image: '/feature-art/learning.svg',
      canvasBg: '#f3f0ff',
    },
    {
      id: 'WjivrljEn',
      slug: 'practicing',
      title: 'Adaptive Practicing',
      category: '02 · Practicing',
      subtitleTag: 'Exam-Grade Drills',
      description:
        'Solve chapter-wise question banks, past-year papers, and timed mock tests calibrated to boost your speed and accuracy.',
      badge: 'Practicing',
      highlights: ['Topic Drills', 'Timed Mocks'],
      featureNumber: '02',
      image: '/feature-art/practicing.svg',
      canvasBg: '#fff1eb',
    },
    {
      id: 'vgrkDVdis',
      slug: 'doubt-saving-playlists',
      title: 'Doubt Saving Playlists',
      category: '03 · Doubt Saving',
      subtitleTag: 'Just Like Instagram Collections',
      description:
        'Bookmark tricky doubts with one tap and group them into custom subject playlists just like saving reels on Instagram.',
      badge: 'Playlist Save',
      highlights: ['Custom Folders', 'Quick Revise'],
      featureNumber: '03',
      image: '/feature-art/doubt-playlist.svg',
      canvasBg: '#fdeef6',
    },
    {
      id: 'kcW63fioa',
      slug: 'exam-roadmaps',
      title: 'Active Exam Roadmaps',
      category: '04 · Roadmaps',
      subtitleTag: 'Structured Milestones',
      description:
        'Follow clear week-by-week preparation roadmaps built for your exact target exam so you always know what to study next.',
      badge: 'Roadmaps',
      highlights: ['Exam Tracks', 'Daily Targets'],
      featureNumber: '04',
      image: '/feature-art/roadmaps.svg',
      canvasBg: '#ebf9f1',
    },
    {
      id: 'HEc_b6tKx',
      slug: 'personalized-ai-mentor',
      title: 'Personalized AI Mentor',
      category: '05 · AI Mentor',
      subtitleTag: '24/7 Smart Guidance',
      description:
        'Get instant step-by-step hints, mistake pattern diagnosis, and personal revision guidance tailored to how you attempt questions.',
      badge: 'AI Mentor',
      highlights: ['Error Insights', 'Instant Hints'],
      featureNumber: '05',
      image: '/feature-art/ai-mentor.svg',
      canvasBg: '#edf5ff',
    },
    {
      id: 'womUvaxzY',
      slug: 'trick-bits',
      title: 'High-Yield Trick Bits',
      category: '06 · Trick Bits',
      subtitleTag: 'Fast Exam Shortcuts',
      description:
        'Remember sharp elimination tactics, formula shortcuts, and bite-sized trick bits that save precious seconds in the exam hall.',
      badge: 'Trick Bits',
      highlights: ['1-Min Hacks', 'Formula Cards'],
      featureNumber: '06',
      image: '/feature-art/trick-bits.svg',
      canvasBg: '#fff7dc',
    },
  ] as CourseItem[],
};

export const HOW_IT_WORKS_DATA = {
  heading: 'Three Simple Steps. A World of Possibilities.',
  closingQuote:
    'Start small, stay consistent, and turn every concept into rank progress.',
  step1: {
    tag: '{ step 01 }',
    title: 'Select the Subject',
    text: 'Pick Physics, Chemistry, or Mathematics tailored to your competitive exam roadmap and target score.',
    mockTitle: 'Select a subject',
    options: ['Physics', 'Chemistry', 'Mathematics'],
    mockCta: 'Start Subject',
  },
  step2: {
    tag: '{ step 02 }',
    title: 'Explore Focused Lessons',
    text: 'Work through crisp concept lessons, solved examples, and structured chapters at your own pace.',
    lessonsBySubject: [
      [
        {
          title: 'Laws of Motion',
          meta: 'Lesson 3 · Completed',
          status: '✓',
        },
        {
          title: 'Electrostatics & Gauss Law',
          meta: 'Lesson 4 · 12 min left',
          status: '68%',
        },
        {
          title: 'Current Electricity',
          meta: 'Lesson 5 · Up next',
          status: '—',
        },
      ],
      [
        {
          title: 'Atomic Structure',
          meta: 'Lesson 2 · Completed',
          status: '✓',
        },
        {
          title: 'Chemical Bonding',
          meta: 'Lesson 3 · 10 min left',
          status: '72%',
        },
        {
          title: 'Thermodynamics',
          meta: 'Lesson 4 · Up next',
          status: '—',
        },
      ],
      [
        {
          title: 'Limits & Continuity',
          meta: 'Lesson 4 · Completed',
          status: '✓',
        },
        {
          title: 'Definite Integration',
          meta: 'Lesson 5 · 15 min left',
          status: '64%',
        },
        {
          title: 'Vector Algebra',
          meta: 'Lesson 6 · Up next',
          status: '—',
        },
      ],
    ],
  },
  step3: {
    tag: '{ step 03 }',
    title: 'Start Learning',
    text: 'Absorb high-yield ideas visually, save doubts into playlists, and practice smarter every day.',
    mockTitle: 'Active Learning',
    photoUrl: '/feature-art/learning.svg',
    statusTitle: 'Concept mastered & bookmarked',
    statusSub: 'Saved to Doubt Playlist & Trick Bits',
  },
};

export const EXPERIENCE_DATA = {
  sectionLabel: 'Built around you',
  wordmark: 'RankUp',
  lessonPhotoUrl:
    'https://framerusercontent.com/images/vYayXT21SByPrtaDjQdlK6jvFoU.jpg?width=1200&height=1798',
  lessonBadge: 'Lesson 4 of 12',
  progressTag: '{ your progress }',
  progressCourse: 'JEE Physics: Rotational Motion',
  progressValue: 68,
  continueLabel: 'Continue',
  benefits: [
    'Flexible, self-paced learning',
    'Practical lessons and exercises',
    'Progress tracking and milestones',
    'A growing library of learning resources',
  ],
  leadHeading: 'Your Goals. Your Pace. Your Progress. ',
  mutedHeading:
    'Learning works best when it feels personal. Create your own routine, revisit lessons whenever you need, and keep building confidence one step at a time.',
  ctaLabel: 'Start Your Learning Journey',
};

export const TESTIMONIAL_DATA = {
  eyebrow: 'Student stories',
  heading: 'Small Steps. Big Rank Jumps.',
  subtitle:
    'Every aspirant’s prep is unique. Targeted practice, saved doubt playlists, and smart insights help turn weak chapters into reliable scores.',
  quote: '“RankUp turned my tricky doubts into my strongest topics.”',
  body: 'Saving missed questions into Doubt Playlists and revising with quick Trick Bits stopped me from repeating silly mistakes across JEE mock tests.',
  author: 'Ananya Sharma',
  role: 'JEE Main Aspirant · 99.4 Percentile',
  photoUrl:
    'https://framerusercontent.com/images/FzrkdnMRXJujRh9u2QwgHENrnHI.jpg?width=1200&height=1200',
  ctaLabel: 'Explore Features',
};

export const FAQ_DATA = {
  heading: 'Everything You Need to Know.',
  subtitle: 'Find answers to common questions about preparing with RankUp.',
  items: [
    {
      id: 'kkYA6djGS',
      question: 'What is RankUp?',
      answer:
        'RankUp is India’s first personalized practicing platform built for competitive exams—combining structured learning, adaptive practice drills, and smart revision tools in one place.',
    },
    {
      id: 'Pe8YSPIFP',
      question: 'Which competitive exams are covered on RankUp?',
      answer:
        'You can prepare for JEE Main, JEE Advanced, NEET, AP & TG EAPCET, MHT CET, KCET, WBJEE, VITEEE, AIT, BITSAT, NDA, and SSC CGL with exam-specific roadmaps and question sets.',
    },
    {
      id: 'peFnmPkJE',
      question: 'How do Instagram-style Doubt Playlists work?',
      answer:
        'Whenever you encounter a tricky question, save it with one tap into custom topic or chapter playlists—just like Instagram collections—for fast revision before mock tests and exam day.',
    },
    {
      id: 'YpnmbxY8f',
      question: 'What does the Personalized AI Mentor do?',
      answer:
        'Your AI Mentor diagnoses recurring mistake patterns, offers step-by-step hints when you get stuck, and recommends daily practice questions tailored to your weak topics.',
    },
    {
      id: 'ewrJ_rkL0',
      question: 'What are Scroll & Learn and Trick Bits?',
      answer:
        'Scroll & Learn lets you grasp visual concepts in a quick, focused feed, while Trick Bits give you 1-minute shortcuts, elimination tactics, and high-yield formula cards.',
    },
    {
      id: 'Fs4QDWe4q',
      question: 'Can I follow an Active Roadmap at my own pace?',
      answer:
        'Yes. Select your target exam and subject, follow weekly milestones built around your schedule, and track your accuracy and lesson progress continuously.',
    },
  ] as FaqItem[],
};

export const CLOSING_CTA_DATA = {
  eyebrow: 'Your next rank',
  title: 'Your Rank Won’t Build Itself.',
  text: 'Take the first step toward your target score. Practice smarter, save tough doubts, and level up every day with RankUp.',
  buttonLabel: 'Start Practicing Today',
};

export const NEWSLETTER_DATA = {
  title: 'Smart Exam Prep for Your Inbox.',
  text: 'Get Trick Bits, exam alerts, and practice strategies to help you rank higher.',
  placeholder: 'Enter your email address',
  buttonLabel: 'Subscribe',
  disclaimer:
    'By subscribing, you agree to receive updates from RankUp. You can unsubscribe at any time.',
};

export const FOOTER_DATA = {
  tagline: 'India’s first personalized practicing platform for competitive exams.',
  followHeading: 'Follow us',
  exploreColumn: {
    heading: 'Explore',
    links: [
      { label: 'Home', href: '#top' },
      { label: 'About Us', href: '#why' },
      { label: 'Features', href: '#featured' },
      { label: 'How It Works', href: '#how-it-works' },
    ],
  },
  resourcesColumn: {
    heading: 'Resources',
    links: [
      { label: 'Exam Tracks', href: '#categories' },
      { label: 'FAQs', href: '#faq' },
      { label: 'Contact', href: '#newsletter' },
      { label: 'Help Center', href: '#faq' },
    ],
  },
  followColumn: {
    heading: 'Follow Us',
    links: [
      { label: 'Instagram', href: 'https://www.instagram.com/' },
      { label: 'LinkedIn', href: 'https://www.linkedin.com/' },
      { label: 'YouTube', href: 'https://www.youtube.com/' },
    ],
  },
  copyright: '© 2026 RankUp. All rights reserved.',
};
