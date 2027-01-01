import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getRegistrationConsents } from '../web/src/features/auth/api/signupApi.ts';

const bodyHtml =
  '<table><tr><th>항목</th><td>이메일</td></tr></table><a href="https://example.com/terms">상세 약관</a>';
const documents = [
  { type: 'AGE_14_CONFIRMATION', version: 'v1', body: '만 14세 이상입니다.' },
  { type: 'TERMS', version: 'v2.0', body: '이용약관', bodyHtml },
  { type: 'PRIVACY', version: 'v1.5', body: '개인정보처리방침' },
  { type: 'PRIVACY_COLLECTION_CONSENT', version: 'v3.1', body: '개인정보 수집·이용 동의' },
];

test('가입 약관 조회는 캐시를 사용하지 않고 게시 버전의 HTML을 보존한다', async (context) => {
  const signal = new AbortController().signal;
  context.mock.method(globalThis, 'fetch', async (path, options) => {
    assert.equal(path, '/api/auth/v1/registration-consents');
    assert.equal(options.cache, 'no-store');
    assert.equal(options.signal, signal);
    return Response.json({ resultCode: 'SUCCESS', data: [...documents].reverse() });
  });

  assert.deepEqual(
    await getRegistrationConsents(signal),
    documents.map((document) => ({ bodyHtml: null, ...document })),
  );
});

const invalidResponses = [
  ['배열이 아닌 응답', { documents }],
  ['필수 문서 누락', documents.slice(0, -1)],
  ['동일 개수의 중복 문서', [...documents.slice(0, -1), documents[0]]],
  ['필수 문서 외 항목', [...documents, { ...documents[0], type: 'MARKETING' }]],
  ['잘못된 요소', [null, ...documents.slice(1)]],
  ['문자열이 아닌 버전', [{ ...documents[0], version: 1 }, ...documents.slice(1)]],
  ['빈 버전', [{ ...documents[0], version: ' ' }, ...documents.slice(1)]],
  ['30자를 넘는 버전', [{ ...documents[0], version: 'x'.repeat(31) }, ...documents.slice(1)]],
  ['빈 본문', [{ ...documents[0], body: ' ' }, ...documents.slice(1)]],
  ['형식이 잘못된 HTML', [{ ...documents[0], bodyHtml: {} }, ...documents.slice(1)]],
];

for (const [name, data] of invalidResponses) {
  test(`가입 약관 조회 실패 · ${name}`, async (context) => {
    context.mock.method(globalThis, 'fetch', async () =>
      Response.json({ resultCode: 'SUCCESS', data }),
    );

    await assert.rejects(getRegistrationConsents(), {
      message: '필수 동의 문서를 불러올 수 없습니다.',
    });
  });
}
