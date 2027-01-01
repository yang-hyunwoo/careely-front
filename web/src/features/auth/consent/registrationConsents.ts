import type { RegistrationConsent } from '../dto/signupDto';

const requiredConsentTypes = [
  'AGE_14_CONFIRMATION',
  'TERMS',
  'PRIVACY',
  'PRIVACY_COLLECTION_CONSENT',
] as const satisfies readonly RegistrationConsent['type'][];

const invalidResponse = '필수 동의 문서를 불러올 수 없습니다.';

export function readRegistrationConsents(data: unknown): RegistrationConsent[] {
  if (!Array.isArray(data) || data.length !== requiredConsentTypes.length) {
    throw new Error(invalidResponse);
  }

  const candidates: unknown[] = data;
  return requiredConsentTypes.map((type) => {
    const candidate = candidates.find(
      (item) => typeof item === 'object' && item !== null && 'type' in item && item.type === type,
    );
    if (
      typeof candidate !== 'object' ||
      candidate === null ||
      !('version' in candidate) ||
      typeof candidate.version !== 'string' ||
      !candidate.version.trim() ||
      candidate.version.length > 30 ||
      !('body' in candidate) ||
      typeof candidate.body !== 'string' ||
      !candidate.body.trim()
    ) {
      throw new Error(invalidResponse);
    }

    const bodyHtml = 'bodyHtml' in candidate ? candidate.bodyHtml : null;
    if (bodyHtml !== null && (typeof bodyHtml !== 'string' || !bodyHtml.trim())) {
      throw new Error(invalidResponse);
    }
    return { type, version: candidate.version, body: candidate.body, bodyHtml };
  });
}
