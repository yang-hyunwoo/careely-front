import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startProfileReadinessPolling as startWeb } from '../web/src/features/auth/profileReadinessPolling.ts';
import { startProfileReadinessPolling as startApp } from '../mobile/src/features/auth/profileReadinessPolling.ts';

for (const [platform, startPolling] of [
  ['web', startWeb],
  ['app', startApp],
]) {
  test(`${platform}: 프로필이 계속 준비되지 않으면 30초 후 멈추고 새로 시도할 수 있다`, async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const statuses = [];
    let checks = 0;
    let ready = false;
    const load = async () => {
      checks += 1;
      return { ready };
    };
    const record = (status) => statuses.push(status);
    startPolling(load, record);
    await Promise.resolve();
    assert.equal(statuses.at(-1), 'pending');

    for (let index = 0; index < 15; index += 1) {
      t.mock.timers.tick(2000);
      await Promise.resolve();
    }
    assert.equal(checks, 15);
    assert.equal(statuses.at(-1), 'timeout');
    t.mock.timers.tick(60_000);
    assert.equal(checks, 15);

    ready = true;
    startPolling(load, record);
    await Promise.resolve();
    assert.equal(statuses.at(-1), 'ready');
    t.mock.timers.tick(60_000);
    assert.equal(checks, 16);
    assert.equal(statuses.at(-1), 'ready');
  });

  test(`${platform}: 화면 이탈은 예약된 재조회와 제한 타이머를 취소한다`, async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const statuses = [];
    let checks = 0;
    const stop = startPolling(
      async () => {
        checks += 1;
        return { ready: false };
      },
      (status) => statuses.push(status),
    );
    await Promise.resolve();
    stop();

    t.mock.timers.tick(60_000);
    assert.equal(checks, 1);
    assert.deepEqual(statuses, ['pending']);
  });

  test(`${platform}: 화면 이탈은 진행 중인 요청을 취소하고 늦은 응답을 무시한다`, async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const statuses = [];
    let signal;
    let resolve;
    const stop = startPolling(
      (requestSignal) => {
        signal = requestSignal;
        return new Promise((complete) => {
          resolve = complete;
        });
      },
      (status) => statuses.push(status),
    );

    stop();
    assert.equal(signal.aborted, true);
    resolve({ ready: true });
    await Promise.resolve();
    t.mock.timers.tick(60_000);
    assert.deepEqual(statuses, []);
  });
}
