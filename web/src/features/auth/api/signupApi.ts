import { apiRequest } from '../../../lib/api/client';
import { readRegistrationConsents } from '../consent/registrationConsents';
import type { RegistrationConsent, SignupRequestDto, SignupResponseDto } from '../dto/signupDto';

export function registerAccount(request: SignupRequestDto): Promise<SignupResponseDto> {
  return apiRequest<SignupResponseDto>('/api/auth/v1/register', {
    method: 'POST',
    body: JSON.stringify({ ...request, nickname: request.nickname.trim() }),
  });
}

export async function getRegistrationConsents(
  signal?: AbortSignal,
): Promise<RegistrationConsent[]> {
  const data = await apiRequest<unknown>('/api/auth/v1/registration-consents', {
    cache: 'no-store',
    signal,
  });
  return readRegistrationConsents(data);
}
