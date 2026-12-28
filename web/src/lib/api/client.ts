import { ApiError, readApiResponse } from './apiResponse';

export async function apiRequest<T>(path: `/api/${string}`, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body != null && !headers.has('Content-Type'))
    headers.set('Content-Type', 'application/json');
  const response = await fetch(path, {
    ...options,
    credentials: 'same-origin',
    headers,
  });
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new ApiError('서버 응답을 확인할 수 없습니다.', response.status);
  }
  return readApiResponse<T>(body, response.status);
}
