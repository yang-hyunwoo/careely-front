import { useEffect, useState } from 'react';
import { getPublishedSignupTerms, getRegistrationConsents } from '../api/signupApi';
import type { PublishedSignupTerm, RegistrationConsent } from '../dto/signupDto';

export const consentTitles: Record<RegistrationConsent['type'], string> = {
  AGE_14_CONFIRMATION: '만 14세 이상입니다',
  TERMS: '이용약관',
  PRIVACY: '개인정보처리방침',
  PRIVACY_COLLECTION_CONSENT: '개인정보 수집·이용 동의',
};

export const publishedTermTitles: Record<PublishedSignupTerm['documentType'], string> = {
  TERMS: '이용약관',
  PRIVACY_POLICY: '개인정보 처리방침',
  PRIVACY_COLLECTION_CONSENT: '개인정보 수집·이용 동의',
};

export function useRegistrationConsents() {
  const [documents, setDocuments] = useState<RegistrationConsent[]>([]);
  const [publishedTerms, setPublishedTerms] = useState<PublishedSignupTerm[]>([]);
  const [publishedChecked, setPublishedChecked] = useState<
    Partial<Record<PublishedSignupTerm['documentType'], boolean>>
  >({});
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
        if (controller.signal.aborted) return;
        setLoadError('가입에 필요한 약관을 확인하지 못했습니다.');
        void getPublishedSignupTerms(controller.signal).then((terms) => {
          if (!controller.signal.aborted) setPublishedTerms(terms);
        });
      });
    return () => controller.abort();
  }, [loadAttempt]);

  function reload() {
    setChecked({});
    setDocuments([]);
    setPublishedTerms([]);
    setPublishedChecked({});
    setLoadError('');
    setLoadAttempt((attempt) => attempt + 1);
  }

  const terms = documents.filter(({ type }) => type !== 'AGE_14_CONFIRMATION');
  const allTermsChecked = terms.length > 0 && terms.every(({ type }) => checked[type]);
  const someTermsChecked = terms.some(({ type }) => checked[type]);

  function toggleAllTerms() {
    setChecked((current) => {
      const nextValue = !terms.every(({ type }) => current[type]);
      const next = { ...current };
      for (const { type } of terms) next[type] = nextValue;
      return next;
    });
  }

  function toggle(type: RegistrationConsent['type']) {
    setChecked((current) => ({ ...current, [type]: !current[type] }));
  }

  function togglePublished(type: PublishedSignupTerm['documentType']) {
    setPublishedChecked((current) => ({ ...current, [type]: !current[type] }));
  }

  function getAcceptedConsents() {
    if (documents.length === 0 || documents.some(({ type }) => !checked[type])) return null;
    return documents.map(({ type, version }) => ({ type, documentVersion: version, agreed: true }));
  }

  return {
    documents,
    publishedTerms,
    publishedChecked,
    checked,
    loadError,
    reload,
    toggle,
    allTermsChecked,
    someTermsChecked,
    toggleAllTerms,
    togglePublished,
    getAcceptedConsents,
  };
}
