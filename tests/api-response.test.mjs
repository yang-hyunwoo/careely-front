import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readApiResponse as readWeb } from '../web/src/lib/api/apiResponse.ts';
import { readApiResponse as readApp } from '../mobile/src/lib/api/apiResponse.ts';

for (const [platform, read] of [
  ['web', readWeb],
  ['app', readApp],
]) {
  test(`${platform}: 성공 응답에서 data를 반환한다`, () => {
    assert.deepEqual(read({ resultCode: 'SUCCESS', data: { id: 1 } }, 200), { id: 1 });
  });

  test(`${platform}: 실패 상태와 서버 오류 코드를 보존한다`, () => {
    assert.throws(
      () => read({ resultCode: 'ERROR', message: '중복 계정', errorCode: 'DUPLICATE' }, 409),
      { message: '중복 계정', status: 409, code: 'DUPLICATE' },
    );
  });

  test(`${platform}: 성공 코드라도 필수 data가 없으면 거부한다`, () => {
    assert.throws(() => read({ resultCode: 'SUCCESS', data: null }, 200), /필요한 데이터/);
  });

  test(`${platform}: 응답 형식이 잘못되면 거부한다`, () => {
    assert.throws(() => read(null, 200), /서버 응답/);
  });
}
