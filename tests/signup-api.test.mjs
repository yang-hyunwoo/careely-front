import assert from 'node:assert/strict';
import { test } from 'node:test';
import { registerAccount as registerWeb } from '../web/src/features/auth/api/signupApi.ts';
import { registerAccount as registerApp } from '../mobile/src/features/auth/api/signupApi.ts';

const request = {
  email: 'user@example.com',
  nickname: '면접연습생',
  password: 'password123',
  passwordConfirmation: 'password123',
  consents: [],
};

for (const [platform, register, expectedPath] of [
  ['web', registerWeb, '/api/auth/v1/register'],
  ['app', registerApp, 'http://10.0.2.2:8080/api/auth/v1/register'],
]) {
  test(`${platform}: 가입 요청에 임의 동의 버전을 추가하지 않고 서버 오류를 전달한다`, async () => {
    const originalFetch = globalThis.fetch;
    const originalUrl = process.env.EXPO_PUBLIC_API_BASE_URL;
    process.env.EXPO_PUBLIC_API_BASE_URL = 'http://10.0.2.2:8080';
    globalThis.fetch = async (path, options) => {
      assert.equal(path, expectedPath);
      assert.equal(options.method, 'POST');
      assert.deepEqual(JSON.parse(options.body), request);
      return Response.json(
        {
          resultCode: 'ERROR',
          message: '필수 약관 버전이 없습니다.',
          errorCode: 'INVALID_CONSENTS',
        },
        { status: 400 },
      );
    };
    try {
      await assert.rejects(register({ ...request, nickname: '\u00a0면접연습생\ufeff' }), {
        message: '필수 약관 버전이 없습니다.',
        status: 400,
      });
    } finally {
      globalThis.fetch = originalFetch;
      if (originalUrl === undefined) delete process.env.EXPO_PUBLIC_API_BASE_URL;
      else process.env.EXPO_PUBLIC_API_BASE_URL = originalUrl;
    }
  });
}
