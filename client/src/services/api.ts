import axios from 'axios';
const KEY = 'incidentiq.accessToken';
export const tokenStore = {
  get: () => sessionStorage.getItem(KEY),
  set: (value: string) => sessionStorage.setItem(KEY, value),
  clear: () => sessionStorage.removeItem(KEY),
};
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
});
api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = 'Bearer ' + token;
  return config;
});
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 401 &&
      tokenStore.get() &&
      !/\/auth\/(login|register)$/.test(error.config?.url || '')
    ) {
      tokenStore.clear();
      window.dispatchEvent(new Event('session-expired'));
    }
    return Promise.reject(error);
  },
);
export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;
    if (data?.errors?.length)
      return data.errors
        .map((item: { field: string; message: string }) => item.field + ': ' + item.message)
        .join('. ');
    return (
      data?.message ||
      (error.code === 'ECONNABORTED'
        ? 'The request timed out. Please try again.'
        : 'Unable to reach the server. Check your connection and try again.')
    );
  }
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}
export async function mutate<T>(
  method: 'post' | 'put' | 'patch' | 'delete',
  url: string,
  body?: unknown,
): Promise<T> {
  const response = await api.request({ method, url, data: body });
  return response.data?.data;
}
