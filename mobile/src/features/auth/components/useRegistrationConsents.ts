import { useEffect, useState } from 'react';
import { getRegistrationConsents } from '../api/signupApi';
import type { RegistrationConsent } from '../dto/signupDto';

export const consentTitles: Record<RegistrationConsent['type'], string> = {
  AGE_14_CONFIRMATION: '만 14세 이상입니다',
  TERMS: '이용약관',
  PRIVACY: '개인정보처리방침',
  PRIVACY_COLLECTION_CONSENT: '개인정보 수집·이용 동의',
};

export function useRegistrationConsents() {
  const [documents, setDocuments] = useState<RegistrationConsent[]>([]);
  const [checked, setChecked] = useState<Partial<Record<RegistrationConsent['type'], boolean>>>({});
  const [loadError, setLoadError] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getRegistrationConsents(controller.signal)
      .then((current) => {
        const currentTypes = new Set(current.map(({ type }) => type));
        if (
          current.length !== Object.keys(consentTitles).length ||
          !Object.keys(consentTitles).every((type) =>
            currentTypes.has(type as RegistrationConsent['type']),
          )
        ) {
          throw new Error('필수 동의 항목이 누락되었습니다.');
        }
        if (!controller.signal.aborted) setDocuments(current);
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadError('약관을 불러오지 못했습니다.');
      });
    return () => controller.abort();
  }, [loadAttempt]);

  function reload() {
    setChecked({});
    setDocuments([]);
    setLoadError('');
    setLoadAttempt((attempt) => attempt + 1);
  }

  function toggle(type: RegistrationConsent['type']) {
    setChecked((current) => ({ ...current, [type]: !current[type] }));
  }

  function getAcceptedConsents() {
    if (documents.length === 0 || documents.some(({ type }) => !checked[type])) return null;
    return documents.map(({ type, version }) => ({ type, documentVersion: version, agreed: true }));
  }

  return { documents, checked, loadError, reload, toggle, getAcceptedConsents };
}
