import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  getPublishedSignupTerms as getWebPublishedTerms,
  getRegistrationConsents as getWebConsents,
  registerAccount as registerWeb,
} from '../web/src/features/auth/api/signupApi.ts';
import {
  getPublishedSignupTerms as getAppPublishedTerms,
  getRegistrationConsents as getAppConsents,
  registerAccount as registerApp,
} from '../mobile/src/features/auth/api/signupApi.ts';

for (const [platform, load] of [
  ['web', getWebPublishedTerms],
  ['app', getAppPublishedTerms],
]) {
  test(`${platform}: 가입 약관 조회가 실패했을 때 읽을 수 있는 게시 문서만 반환한다`, async (context) => {
    const originalUrl = process.env.EXPO_PUBLIC_API_BASE_URL;
    process.env.EXPO_PUBLIC_API_BASE_URL = 'http://10.0.2.2:8080';
    context.after(() => {
      if (originalUrl === undefined) delete process.env.EXPO_PUBLIC_API_BASE_URL;
      else process.env.EXPO_PUBLIC_API_BASE_URL = originalUrl;
    });
    context.mock.method(globalThis, 'fetch', async (path) => {
      const type = path.split('/').at(-1);
      if (type === 'PRIVACY_COLLECTION_CONSENT') {
        return Response.json({ resultCode: 'ERROR' }, { status: 404 });
      }
      return Response.json({
        resultCode: 'SUCCESS',
        data: { documentType: type, version: 'v1', bodyHtml: '<p>게시 약관</p>' },
      });
    });
    const terms = await load(new AbortController().signal);
    assert.deepEqual(
      terms.map(({ documentType }) => documentType),
      ['TERMS', 'PRIVACY_POLICY'],
    );
  });
}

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

for (const [platform, load, register] of [
  ['web', getWebConsents, registerWeb],
  ['app', getAppConsents, registerApp],
]) {
  test(`${platform}: 새 버전을 조회해 다시 동의한 버전으로만 제출한다`, async (context) => {
    const originalUrl = process.env.EXPO_PUBLIC_API_BASE_URL;
    process.env.EXPO_PUBLIC_API_BASE_URL = 'http://10.0.2.2:8080';
    context.after(() => {
      if (originalUrl === undefined) delete process.env.EXPO_PUBLIC_API_BASE_URL;
      else process.env.EXPO_PUBLIC_API_BASE_URL = originalUrl;
    });

    let version = 'v1';
    const submissions = [];
    context.mock.method(globalThis, 'fetch', async (path, options) => {
      if (path.endsWith('/registration-consents')) {
        return Response.json({
          resultCode: 'SUCCESS',
          data: [
            { type: 'AGE_14_CONFIRMATION', version: 'v1', body: '만 14세 이상입니다.' },
            { type: 'TERMS', version: 'v1', body: '이용약관' },
            { type: 'PRIVACY', version: 'v1', body: '개인정보처리방침' },
            {
              type: 'PRIVACY_COLLECTION_CONSENT',
              version,
              body: `개인정보 수집·이용 동의 ${version}`,
            },
          ],
        });
      }
      const submitted = JSON.parse(options.body).consents;
      submissions.push(submitted);
      if (
        submitted.find(({ type }) => type === 'PRIVACY_COLLECTION_CONSENT').documentVersion !==
        version
      ) {
        return Response.json(
          {
            resultCode: 'ERROR',
            errCode: 'CONSENT_VERSION_CHANGED',
            message: '새 약관에 다시 동의해 주세요.',
          },
          { status: 409 },
        );
      }
      return Response.json(
        { resultCode: 'SUCCESS', data: { memberProfileStatus: 'PENDING' } },
        { status: 202 },
      );
    });

    const agree = (documents) =>
      documents.map(({ type, version }) => ({ type, documentVersion: version, agreed: true }));
    const initial = await load();
    version = 'v2';
    await assert.rejects(register({ ...request, consents: agree(initial) }), {
      status: 409,
      code: 'CONSENT_VERSION_CHANGED',
    });
    const updated = await load();
    assert.equal(updated[3].body, '개인정보 수집·이용 동의 v2');
    assert.equal(submissions.length, 1);
    await register({ ...request, consents: agree(updated) });
    assert.deepEqual(submissions[1], agree(updated));
  });
}
