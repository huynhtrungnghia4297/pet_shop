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
export const MEMBER_SESSION_STORAGE_KEY = 'pawpalace_auth_session_v1';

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
    const rawSession = window.localStorage.getItem(MEMBER_SESSION_STORAGE_KEY);
    if (rawSession) {
      const parsed = JSON.parse(rawSession) as {
        accessToken?: string;
        token?: string;
      };
      const sessionToken = parsed?.accessToken || parsed?.token;
      if (sessionToken && sessionToken.trim().length > 0) {
        return sessionToken.trim();
      }
    }

    const adminToken = window.localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY);
    if (adminToken && adminToken.trim().length > 0) {
      return adminToken.trim();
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

export function setRoleCookie(role: string | null): void {
  if (typeof document === 'undefined') return;
  try {
    if (role) {
      document.cookie = `pawpalace_role=${encodeURIComponent(role)}; path=/; max-age=43200; SameSite=Lax`;
    } else {
      document.cookie = 'pawpalace_role=; path=/; max-age=0; SameSite=Lax';
    }
  } catch {
    // Ignore cookie write errors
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

function getFriendlyStatusMessage(status: number): string {
  switch (status) {
    case 400:
      return 'Thông tin gửi lên chưa hợp lệ. Vui lòng kiểm tra lại dữ liệu.';
    case 401:
      return 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.';
    case 403:
      return 'Bạn không có quyền thực hiện thao tác này.';
    case 404:
      return 'Không tìm thấy dữ liệu yêu cầu.';
    case 409:
      return 'Dữ liệu bị trùng lặp trong hệ thống. Vui lòng kiểm tra lại.';
    case 500:
    case 502:
    case 503:
      return 'Máy chủ PawPalace đang tạm thời bận. Vui lòng thử lại sau ít phút.';
    default:
      return `Đã xảy ra lỗi kết nối (mã ${status}). Vui lòng thử lại.`;
  }
}

function extractFirstValidationError(
  errors?: string[] | Record<string, string[]>
): string | null {
  if (!errors) return null;
  if (Array.isArray(errors)) {
    const first = errors.find((item) => typeof item === 'string' && item.trim());
    return first?.trim() || null;
  }
  for (const list of Object.values(errors)) {
    if (Array.isArray(list)) {
      const first = list.find((item) => typeof item === 'string' && item.trim());
      if (first) return first.trim();
    }
  }
  return null;
}

/**
 * Generic HTTP Client matching ASP.NET Core Web API JSON (camelCase) contract
 * Automatically attaches X-Tenant-Id and Authorization: Bearer <token> (when present)
 * Safely catches network errors & extracts clean Vietnamese error messages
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

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
    });
  } catch {
    return {
      success: false,
      data: null as T,
      message:
        'Không thể kết nối tới máy chủ PawPalace API. Vui lòng kiểm tra kết nối mạng hoặc khởi chạy dịch vụ Backend.',
      timestamp: new Date().toISOString(),
    };
  }

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json') || contentType.includes('application/problem+json')) {
    try {
      const payload = (await response.json()) as Partial<ApiResponse<T>> & {
        title?: string;
        detail?: string;
      };

      if (typeof payload?.success === 'boolean') {
        const cleanMessage =
          (payload.message && payload.message.trim()) ||
          extractFirstValidationError(payload.errors) ||
          (payload.success ? 'Thành công' : getFriendlyStatusMessage(response.status));

        return {
          success: payload.success,
          data: (payload.data ?? null) as T,
          message: cleanMessage,
          errors: payload.errors,
          timestamp: payload.timestamp || new Date().toISOString(),
        };
      }

      if (!response.ok) {
        const extracted =
          extractFirstValidationError(payload?.errors) ||
          payload?.message ||
          payload?.detail ||
          getFriendlyStatusMessage(response.status);

        return {
          success: false,
          data: null as T,
          message: extracted,
          errors: payload?.errors,
          timestamp: new Date().toISOString(),
        };
      }

      return buildApiResponse(payload as unknown as T, 'Thành công', true);
    } catch {
      return {
        success: false,
        data: null as T,
        message: getFriendlyStatusMessage(response.status),
        timestamp: new Date().toISOString(),
      };
    }
  }

  if (!response.ok) {
    return {
      success: false,
      data: null as T,
      message: getFriendlyStatusMessage(response.status),
      timestamp: new Date().toISOString(),
    };
  }

  return buildApiResponse(null as T, 'Thành công', true);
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
