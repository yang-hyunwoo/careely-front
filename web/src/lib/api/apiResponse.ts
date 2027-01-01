export type ApiResponse<T> = {
  resultCode: 'SUCCESS' | 'ERROR';
  message: string;
  data: T | null;
  errCode?: string | null;
  errorCode: string | null;
  timestamp: string;
};

export class ApiError extends Error {
  readonly status: number;
  readonly code: string | null;

  constructor(message: string, status: number, code: string | null = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export function readApiResponse<T>(body: unknown, status: number): T {
  if (typeof body !== 'object' || body === null) {
    throw new ApiError('서버 응답을 확인할 수 없습니다.', status);
  }
  const response = body as Partial<ApiResponse<T>>;
  if (response.resultCode !== 'SUCCESS' || status >= 400) {
    throw new ApiError(
      typeof response.message === 'string' ? response.message : '요청을 처리하지 못했습니다.',
      status,
      typeof response.errCode === 'string' ? response.errCode : (response.errorCode ?? null),
    );
  }
  if (response.data == null) {
    throw new ApiError('서버 응답에 필요한 데이터가 없습니다.', status);
  }
  return response.data;
}
