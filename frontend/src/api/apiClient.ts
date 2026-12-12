const rawBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
const API_ORIGIN = rawBaseUrl.endsWith('/api') ? rawBaseUrl.slice(0, -4) : rawBaseUrl;

/**
 * Resolve an API endpoint path against `VITE_API_BASE_URL` in production
 * (e.g. Vercel -> Railway) or relative `/api/...` in local Vite dev.
 */
export function apiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const apiPath =
    normalizedPath.startsWith('/api/') || normalizedPath === '/api'
      ? normalizedPath
      : `/api${normalizedPath}`;
  return API_ORIGIN ? `${API_ORIGIN}${apiPath}` : apiPath;
}
