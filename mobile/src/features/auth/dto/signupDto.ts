export type ConsentDto = {
  type: 'AGE_14_CONFIRMATION' | 'TERMS' | 'PRIVACY' | 'PRIVACY_COLLECTION_CONSENT' | 'MARKETING';
  documentVersion: string;
  agreed: boolean;
};

export type SignupRequestDto = {
  email: string;
  nickname: string;
  password: string;
  passwordConfirmation: string;
  consents: ConsentDto[];
};

export type SignupResponseDto = {
  accountId: string;
  memberProfileStatus: 'PENDING';
};

export type RegistrationConsent = {
  type: 'AGE_14_CONFIRMATION' | 'TERMS' | 'PRIVACY' | 'PRIVACY_COLLECTION_CONSENT';
  version: string;
  body: string;
  bodyHtml: string | null;
};

export type PublishedSignupTerm = {
  documentType: 'TERMS' | 'PRIVACY_POLICY' | 'PRIVACY_COLLECTION_CONSENT';
  version: string;
  bodyHtml: string;
};
