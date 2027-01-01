/** 회원가입과 푸터에서 열람할 공개 약관입니다. */
export const termsDocuments = [
  { slug: 'terms', type: 'TERMS', title: '서비스 이용약관' },
  { slug: 'privacy-policy', type: 'PRIVACY_POLICY', title: '개인정보 처리방침' },
  {
    slug: 'privacy-collection-consent',
    type: 'PRIVACY_COLLECTION_CONSENT',
    title: '개인정보 수집·이용 동의',
  },
] as const;

export type TermsDocument = (typeof termsDocuments)[number];
