import type { ApiResponse } from '@/types';

/**
 * ASP.NET Core Web API Configuration
 * Toggle NEXT_PUBLIC_MOCK_MODE=false in .env.local to connect directly to .NET Core Backend
 */
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5210/api';

export const MOCK_MODE = process.env.NEXT_PUBLIC_MOCK_MODE !== 'false';

export const TENANT_ID = process.env.NEXT_PUBLIC_TENANT_ID || 'demo-shop';

export const DATA_SYNC_EVENT = 'pawpalace:data-updated';
export const ADMIN_TOKEN_STORAGE_KEY = 'pawpalace_admin_token_v1';
const MEMBER_SESSION_STORAGE_KEY = 'pawpalace_auth_session_v1';

export function buildApiResponse<T>(
  data: T,
  message = 'Thành công',
  success = true
): ApiResponse<T> {
  return {
    success,
    data,
    message,
    timestamp: new Date().toISOString(),
  };
}

export function getStoredAuthToken(): string | null {
  if (typeof window === 'undefined') return null;

  try {
    const adminToken = window.localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY);
    if (adminToken && adminToken.trim().length > 0) {
      return adminToken.trim();
    }

    const rawSession = window.localStorage.getItem(MEMBER_SESSION_STORAGE_KEY);
    if (rawSession) {
      const parsed = JSON.parse(rawSession) as { accessToken?: string };
      if (parsed?.accessToken && parsed.accessToken.trim().length > 0) {
        return parsed.accessToken.trim();
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function setAdminAuthToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (token) {
      window.localStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage write errors in restricted browsing contexts
  }
}

/**
 * Dispatches cross-component sync event after live API mutations or local writes
 */
export function notifyDataSync(key?: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent(DATA_SYNC_EVENT, { detail: { key } })
  );
}

/**
 * Generic HTTP Client matching ASP.NET Core Web API JSON (camelCase) contract
 * Automatically attaches X-Tenant-Id and Authorization: Bearer <token> (when present)
 */
export async function fetchApi<T>(
  endpoint: string,
  options?: RequestInit
): Promise<ApiResponse<T>> {
  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
  const token = getStoredAuthToken();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-Tenant-Id': TENANT_ID,
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (options?.headers) {
    const extra = new Headers(options.headers);
    extra.forEach((value, key) => {
      headers[key] = value;
    });
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    const payload = (await response.json()) as ApiResponse<T>;
    if (typeof payload?.success === 'boolean') {
      return payload;
    }
  }

  if (!response.ok) {
    const errorText = await response.text().catch(() => response.statusText);
    return {
      success: false,
      data: null as T,
      message: errorText || `API Error (${response.status})`,
      timestamp: new Date().toISOString(),
    };
  }

  return (await response.json()) as ApiResponse<T>;
}

/**
 * LocalStorage persistence adapter with SSR safety & instant cross-component sync
 */
export function readLocalRepository<T>(key: string, fallbackSeed: T): T {
  if (typeof window === 'undefined') {
    return fallbackSeed;
  }

  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      window.localStorage.setItem(key, JSON.stringify(fallbackSeed));
      return fallbackSeed;
    }
    return JSON.parse(raw) as T;
  } catch {
    return fallbackSeed;
  }
}

export function writeLocalRepository<T>(key: string, data: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(data));
    notifyDataSync(key);
  } catch (err) {
    console.error('Failed to persist local repository:', err);
  }
}

export function subscribeDataSync(
  key: string,
  callback: () => void
): () => void {
  if (typeof window === 'undefined') return () => {};

  const handleCustom = (event: Event) => {
    const customEvent = event as CustomEvent<{ key?: string }>;
    if (!customEvent.detail?.key || customEvent.detail.key === key) {
      callback();
    }
  };

  const handleStorage = (event: StorageEvent) => {
    if (event.key === key) {
      callback();
    }
  };

  window.addEventListener(DATA_SYNC_EVENT, handleCustom);
  window.addEventListener('storage', handleStorage);

  return () => {
    window.removeEventListener(DATA_SYNC_EVENT, handleCustom);
    window.removeEventListener('storage', handleStorage);
  };
}
