import { apiRequest } from '../../../lib/api/client';
import type { SignupRequestDto, SignupResponseDto } from '../dto/signupDto';

export function registerAccount(request: SignupRequestDto): Promise<SignupResponseDto> {
  return apiRequest<SignupResponseDto>('/api/auth/v1/register', {
    method: 'POST',
    body: JSON.stringify({ ...request, nickname: request.nickname.trim() }),
  });
}
