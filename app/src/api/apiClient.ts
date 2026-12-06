import { API_CONFIG } from '@/config/api';
import { secureStore } from '@/lib/storage/secureStore';

export class ApiError extends Error {
  status: number;
  data: any;

  constructor(status: number, message: string, data?: any) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

interface RequestOptions extends RequestInit {
  data?: any;
  params?: Record<string, string | number | boolean | undefined>;
  skipAuth?: boolean;
  timeoutMs?: number;
}

let isRefreshing = false;
let failedQueue: { resolve: (token: string) => void; reject: (error: any) => void }[] = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((promise) => {
    if (error) {
      promise.reject(error);
    } else if (token) {
      promise.resolve(token);
    }
  });
  failedQueue = [];
};

/**
 * Perform token refresh via POST /api/auth/token/refresh/
 */
async function performTokenRefresh(): Promise<string> {
  const refreshToken = await secureStore.getRefreshToken();
  if (!refreshToken) {
    throw new ApiError(401, 'No refresh token available');
  }

  const response = await fetch(`${API_CONFIG.BASE_URL}/auth/token/refresh/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ refresh: refreshToken }),
  });

  if (!response.ok) {
    await secureStore.clearTokens();
    throw new ApiError(response.status, 'Session expired. Please log in again.');
  }

  const data = await response.json();
  const newAccessToken = data.access;

  if (!newAccessToken) {
    await secureStore.clearTokens();
    throw new ApiError(401, 'Invalid refresh token response');
  }

  await secureStore.saveTokens({
    access: newAccessToken,
    refresh: refreshToken,
  });

  return newAccessToken;
}

/**
 * Main API request client supporting auto-bearer token injection,
 * query params, and auto 401 refresh token retry.
 */
export async function apiClient<T = any>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const { params, data, skipAuth, timeoutMs, headers: customHeaders, ...restOptions } = options;
  if (data && !restOptions.body) {
    restOptions.body = JSON.stringify(data);
  }

  let url = endpoint.startsWith('http') ? endpoint : `${API_CONFIG.BASE_URL}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;
  if (params) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null) {
        searchParams.append(key, String(val));
      }
    });
    const queryString = searchParams.toString();
    if (queryString) {
      url += (url.includes('?') ? '&' : '?') + queryString;
    }
  }

  const method = (restOptions.method || 'GET').toUpperCase();
  console.log(`[apiClient] ${method} ${url}`);

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...(customHeaders as Record<string, string>),
  };

  if (!skipAuth) {
    const accessToken = await secureStore.getAccessToken();
    if (accessToken) {
      headers['Authorization'] = `Bearer ${accessToken}`;
    }
  }

  let response: Response;
  const effectiveTimeout = timeoutMs ?? API_CONFIG.TIMEOUT_MS;
  const controller = new AbortController();
  const timeoutId = effectiveTimeout > 0 ? setTimeout(() => controller.abort(), effectiveTimeout) : null;
  try {
    response = await fetch(url, {
      ...restOptions,
      headers,
      signal: restOptions.signal ?? controller.signal,
    });
    console.log(`[apiClient] ${response.status} ${method} ${url}`);
  } catch (netError: any) {
    if (netError?.name === 'AbortError') {
      console.warn(`[apiClient] Request timed out (${effectiveTimeout}ms) for ${method} ${url}`);
      throw new ApiError(408, 'Request timed out. Please check your connection.', netError);
    }
    console.error(`[apiClient] Network request failed for ${method} ${url}:`, netError?.message || netError);
    throw new ApiError(0, 'Network request failed. Please check your connection.', netError);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }

  // Handle 401 Unauthorized token refresh retry logic
  if (response.status === 401 && !skipAuth && !endpoint.includes('/auth/login') && !endpoint.includes('/auth/token/refresh')) {
    if (isRefreshing) {
      return new Promise<string>((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      })
        .then((newToken) => {
          headers['Authorization'] = `Bearer ${newToken}`;
          return fetch(url, { ...restOptions, headers }).then((res) => res.json());
        });
    }

    isRefreshing = true;

    try {
      const newToken = await performTokenRefresh();
      processQueue(null, newToken);
      isRefreshing = false;

      // Retry original request with new access token
      headers['Authorization'] = `Bearer ${newToken}`;
      const retryResponse = await fetch(url, {
        ...restOptions,
        headers,
      });

      if (!retryResponse.ok) {
        const errData = await retryResponse.json().catch(() => ({}));
        console.error(`[apiClient] Retry failed with ${retryResponse.status} ${url}:`, errData);
        throw new ApiError(retryResponse.status, errData.detail || 'Request failed after refresh', errData);
      }

      return await retryResponse.json();
    } catch (refreshErr) {
      processQueue(refreshErr, null);
      isRefreshing = false;
      throw refreshErr;
    }
  }

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    console.error(`[apiClient] Error ${response.status} from ${method} ${url}:`, errData);
    const message = errData.detail || errData.message || `Request failed with status ${response.status}`;
    throw new ApiError(response.status, message, errData);
  }

  // If status is 204 No Content
  if (response.status === 204) {
    return {} as T;
  }

  return await response.json();
}
