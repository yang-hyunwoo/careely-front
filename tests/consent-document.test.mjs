import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createConsentDocumentHtml as renderWeb } from '../web/src/features/auth/components/consentDocumentHtml.ts';
import {
  createConsentDocumentHtml as renderAndroid,
  isExternalConsentLink,
} from '../mobile/src/features/auth/components/consentDocumentHtml.ts';

const href = 'https://example.com/terms/details?version=v2';
const publishedBody = `<table><caption>수집 항목</caption><thead><tr><th scope="col">항목</th></tr></thead>
<tbody><tr><td colspan="2">이메일</td></tr></tbody></table><p><a href="${href}">상세 정책</a></p>`;

for (const [platform, render] of [
  ['웹', renderWeb],
  ['Android', renderAndroid],
]) {
  test(`${platform} 가입 약관에서 게시본의 링크 목적지와 표 구조를 유지한다`, () => {
    const html = render(publishedBody);
    assert.ok(html.includes(publishedBody));
    assert.match(html, /Content-Security-Policy.*default-src 'none'/);
  });
}

test('Android 약관은 HTTP, HTTPS 및 메일 링크만 외부 앱에서 연다', () => {
  assert.equal(isExternalConsentLink(href), true);
  assert.equal(isExternalConsentLink('mailto:privacy@example.com'), true);
  for (const url of [
    'javascript:alert(1)',
    'file:///private',
    'intent://settings',
    'about:blank',
  ]) {
    assert.equal(isExternalConsentLink(url), false);
  }
});
