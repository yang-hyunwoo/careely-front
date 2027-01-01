import { apiRequest } from '../../../lib/api/client';
import { readRegistrationConsents } from '../consent/registrationConsents';
import type {
  PublishedSignupTerm,
  RegistrationConsent,
  SignupRequestDto,
  SignupResponseDto,
} from '../dto/signupDto';

export function registerAccount(request: SignupRequestDto): Promise<SignupResponseDto> {
  return apiRequest<SignupResponseDto>('/api/auth/v1/register', {
    method: 'POST',
    body: JSON.stringify({ ...request, nickname: request.nickname.trim() }),
  });
}

export async function getPublishedSignupTerms(signal: AbortSignal): Promise<PublishedSignupTerm[]> {
  const types = ['TERMS', 'PRIVACY_POLICY', 'PRIVACY_COLLECTION_CONSENT'] as const;
  const results = await Promise.allSettled(
    types.map(async (type) => {
      const document = await apiRequest<PublishedSignupTerm>(`/api/support/v1/terms/${type}`, {
        signal,
        cache: 'no-store',
      });
      if (
        document.documentType !== type ||
        typeof document.version !== 'string' ||
        !document.version.trim() ||
        typeof document.bodyHtml !== 'string' ||
        !document.bodyHtml.trim()
      ) {
        throw new Error('게시 약관의 응답 형식이 올바르지 않습니다.');
      }
      return document;
    }),
  );
  return results.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []));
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
