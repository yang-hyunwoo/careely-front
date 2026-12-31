export type ConsentDto = {
  type: 'AGE_14_CONFIRMATION' | 'TERMS' | 'PRIVACY' | 'MARKETING';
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
