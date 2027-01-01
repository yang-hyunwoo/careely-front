import assert from 'node:assert/strict';
import test from 'node:test';
import { getSignupPasswordRules } from '../mobile/src/features/auth/components/signupPasswordRules.ts';

import { getSignupPasswordRules as getWebSignupPasswordRules } from '../web/src/features/auth/components/signupPasswordRules.ts';

test('앱 가입 비밀번호의 길이, 영문, 숫자, 특수문자 조건을 각각 확인한다', () => {
  const unmet = (password) =>
    getSignupPasswordRules(password)
      .filter(({ met }) => !met)
      .map(({ label }) => label);

  assert.deepEqual(unmet('abc123!x'), []);
  assert.deepEqual(unmet('abc123!'), ['8~128자']);
  assert.deepEqual(unmet(`abc123!${'x'.repeat(121)}`), []);
  assert.deepEqual(unmet(`abc123!${'x'.repeat(122)}`), ['8~128자']);
  assert.deepEqual(unmet('1234567!'), ['영문']);
  assert.deepEqual(unmet('abcdefg!'), ['숫자']);
  assert.deepEqual(unmet('abc1234 '), ['특수문자']);
});

test('웹 가입은 앱과 같은 비밀번호 규칙을 적용한다', () => {
  const passwords = [
    '',
    'abc123!x',
    'abc123!',
    '1234567!',
    'abcdefg!',
    'abc1234 ',
    'abc1234₩',
    'a1!' + 'x'.repeat(126),
  ];
  for (const password of passwords) {
    assert.deepEqual(getWebSignupPasswordRules(password), getSignupPasswordRules(password));
  }
});
