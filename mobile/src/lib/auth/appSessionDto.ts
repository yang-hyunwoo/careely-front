export type LoginRequestDto = { email: string; password: string };
export type AppTokenDto = {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
};
