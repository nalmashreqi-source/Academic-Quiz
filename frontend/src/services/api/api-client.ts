import axios, { AxiosError, type AxiosRequestConfig } from 'axios';

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? 'http://localhost:3000/api';
const TOKEN_STORAGE_KEY = 'academia_quiz_access_token';

export class ApiError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
  }
}

let onUnauthorizedCallback: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorizedCallback = handler;
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string) {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
}

export function clearStoredToken() {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
}

export interface ApiRequestConfig extends AxiosRequestConfig {
  requiresAuth?: boolean;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const customConfig = config as ApiRequestConfig;
  if (typeof FormData !== 'undefined' && customConfig.data instanceof FormData) {
    delete config.headers['Content-Type'];
  }
  if (customConfig.requiresAuth !== false) {
    const token = getStoredToken();
    if (token) {
      config.headers.set('Authorization', `Bearer ${token}`);
    }
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string | string[] }>) => {
    const statusCode = error.response?.status ?? 0;
    const customConfig = error.config as ApiRequestConfig | undefined;

    if (statusCode === 401 && customConfig?.requiresAuth !== false) {
      clearStoredToken();
      onUnauthorizedCallback?.();
    }

    const rawMessage = error.response?.data?.message;
    let message = 'حدث خطأ غير متوقع، يرجى المحاولة لاحقًا.';
    if (Array.isArray(rawMessage)) {
      message = rawMessage.join('، ');
    } else if (typeof rawMessage === 'string') {
      message = rawMessage;
    } else if (error.message) {
      message = error.message;
    }

    return Promise.reject(new ApiError(message, statusCode));
  },
);

export async function apiRequest<T>(path: string, config: ApiRequestConfig = {}): Promise<T> {
  const response = await apiClient.request<T>({
    url: path,
    ...config,
  });
  return response.data;
}
