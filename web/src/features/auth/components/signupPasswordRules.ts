export const signupPasswordMaxLength = 128;

export function getSignupPasswordRules(password: string) {
  return [
    { label: '8~128자', met: password.length >= 8 && password.length <= signupPasswordMaxLength },
    { label: '영문', met: /[a-z]/i.test(password) },
    { label: '숫자', met: /[0-9]/.test(password) },
    { label: '특수문자', met: /[\p{P}\p{S}]/u.test(password) },
  ];
}
