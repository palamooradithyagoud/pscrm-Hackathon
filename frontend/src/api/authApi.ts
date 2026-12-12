const apiUrl = (path: string) => `/api${path}`;

export interface AuthUser {
  user_id: string;
  email: string;
  username: string;
  email_verified: boolean;
}

export interface RequestOtpResponse {
  message: string;
  email: string;
  expires_in_seconds: number;
  email_delivered: boolean;
  dev_otp?: string | null;
}

export interface VerifyOtpResponse {
  access_token: string;
  token_type: string;
  user: AuthUser;
}

const TOKEN_KEY = 'rankup_auth_token';
const USER_KEY = 'rankup_auth_user';

export function getStoredAuthToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getStoredAuthUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function saveAuthSession(token: string, user: AuthUser): void {
  try {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // ignore storage errors
  }
}

export function clearAuthSession(): void {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    // ignore storage errors
  }
}

export function getAuthHeaders(): Record<string, string> {
  const token = getStoredAuthToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function requestEmailOtp(email: string, username: string): Promise<RequestOtpResponse> {
  const res = await fetch(apiUrl('/auth/request-otp'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, username }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || 'Could not send verification code.');
  }
  return data as RequestOtpResponse;
}

export async function verifyEmailOtp(
  email: string,
  username: string,
  otpCode: string,
): Promise<VerifyOtpResponse> {
  const res = await fetch(apiUrl('/auth/verify-otp'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, username, otp_code: otpCode }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || 'Verification failed.');
  }
  const parsed = data as VerifyOtpResponse;
  saveAuthSession(parsed.access_token, parsed.user);
  return parsed;
}

export async function fetchCurrentUser(): Promise<AuthUser | null> {
  const token = getStoredAuthToken();
  if (!token) return null;
  const res = await fetch(apiUrl('/auth/me'), {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    clearAuthSession();
    return null;
  }
  const user = (await res.json()) as AuthUser;
  saveAuthSession(token, user);
  return user;
}
