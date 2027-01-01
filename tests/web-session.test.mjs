import assert from 'node:assert/strict';
import { test } from 'node:test';
import { useWebSession } from '../web/src/lib/auth/webSessionStore.ts';

function success(data) {
  return Response.json({ resultCode: 'SUCCESS', message: '완료', data });
}

function unauthorized() {
  return Response.json(
    { resultCode: 'ERROR', message: '인증 실패', errorCode: 'INVALID_REFRESH_TOKEN' },
    { status: 401 },
  );
}

function installSharedLock() {
  const locks = new Map();
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      locks: {
        request(name, _options, callback) {
          const next = (locks.get(name) ?? Promise.resolve()).then(callback);
          locks.set(
            name,
            next.catch(() => undefined),
          );
          return next;
        },
      },
    },
  });
}

test('진행 중인 복구 응답이 새 로그인 쿠키를 덮어쓰지 않는다', async (t) => {
  installSharedLock();
  useWebSession.setState(useWebSession.getInitialState(), true);
  const refreshStarted = Promise.withResolvers();
  const finishRefresh = Promise.withResolvers();
  const calls = [];
  let cookie = 'old-session';
  t.mock.method(globalThis, 'fetch', async (path) => {
    if (path === '/api/auth/v1/csrf') return success({ token: 'csrf', headerName: 'X-XSRF-TOKEN' });
    if (path === '/api/auth/v1/web/refresh') {
      calls.push('refresh started');
      refreshStarted.resolve();
      await finishRefresh.promise;
      cookie = 'rotated-old-session';
      calls.push('refresh cookie saved');
      return success({ accessToken: 'old-access', tokenType: 'Bearer' });
    }
    assert.equal(path, '/api/auth/v1/web/login');
    calls.push('login cookie saved');
    cookie = 'new-session';
    return success({ accessToken: 'new-access', tokenType: 'Bearer' });
  });

  const session = await import('../web/src/lib/auth/webSession.ts?tab=overlap');
  const restoring = session.restoreWebSession();
  await refreshStarted.promise;
  const login = session.loginWeb({ email: 'user@example.com', password: 'password' });
  await new Promise(setImmediate);
  finishRefresh.resolve();
  await Promise.all([restoring, login]);

  assert.deepEqual(calls, ['refresh started', 'refresh cookie saved', 'login cookie saved']);
  assert.equal(cookie, 'new-session');
  assert.equal(useWebSession.getState().accessToken, 'new-access');
});

test('두 웹 탭의 Refresh Token 회전을 직렬화한다', async () => {
  installSharedLock();
  useWebSession.setState(useWebSession.getInitialState(), true);
  const originalFetch = globalThis.fetch;
  let cookie = 'refresh-0';
  let rotations = 0;
  let active = 0;
  let maxActive = 0;
  globalThis.fetch = async (path) => {
    if (path === '/api/auth/v1/csrf') return success({ token: 'csrf', headerName: 'X-XSRF-TOKEN' });
    assert.equal(path, '/api/auth/v1/web/refresh');
    const sentCookie = cookie;
    active++;
    maxActive = Math.max(maxActive, active);
    await new Promise((resolve) => setTimeout(resolve, 5));
    active--;
    if (sentCookie !== cookie) return unauthorized();
    cookie = `refresh-${++rotations}`;
    return success({ accessToken: `access-${rotations}`, tokenType: 'Bearer' });
  };
  try {
    const [firstTab, secondTab] = await Promise.all([
      import('../web/src/lib/auth/webSession.ts?tab=first'),
      import('../web/src/lib/auth/webSession.ts?tab=second'),
    ]);
    const tokens = await Promise.all([firstTab.refreshWeb(), secondTab.refreshWeb()]);
    assert.deepEqual(tokens, ['access-1', 'access-2']);
    assert.equal(maxActive, 1);
    assert.equal(rotations, 2);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('무효화된 웹 세션은 자동 재발급으로 복원하지 않는다', async () => {
  installSharedLock();
  const originalFetch = globalThis.fetch;
  const accessChanges = [];
  const unsubscribe = useWebSession.subscribe((state) => accessChanges.push(state.accessToken));
  let refreshCalls = 0;
  globalThis.fetch = async (path) => {
    if (path === '/api/auth/v1/csrf') return success({ token: 'csrf', headerName: 'X-XSRF-TOKEN' });
    if (path === '/api/auth/v1/web/login') {
      return success({ accessToken: 'access-1', tokenType: 'Bearer' });
    }
    if (path === '/api/auth/v1/web/refresh') {
      refreshCalls++;
      return unauthorized();
    }
    return unauthorized();
  };
  try {
    const session = await import('../web/src/lib/auth/webSession.ts?tab=expired');
    assert.equal('clearWebSession' in session, false);
    await session.loginWeb({ email: 'user@example.com', password: 'password' });
    assert.equal(useWebSession.getState().accessToken, 'access-1');
    await assert.rejects(session.authenticatedWebRequest('/api/private'), { status: 401 });
    await assert.rejects(session.refreshWeb(), /다시 로그인/);
    assert.equal(refreshCalls, 1);
    assert.equal(useWebSession.getState().expired, true);
    assert.equal(useWebSession.getState().accessToken, null);
    assert.ok(accessChanges.includes('access-1'));
    assert.equal(accessChanges.at(-1), null);
  } finally {
    unsubscribe();
    globalThis.fetch = originalFetch;
  }
});

test('초기 세션 복구는 중복 요청을 합치고 연결 실패 후 재시도할 수 있다', async (t) => {
  installSharedLock();
  useWebSession.setState(useWebSession.getInitialState(), true);
  let refreshCalls = 0;
  t.mock.method(globalThis, 'fetch', async (path) => {
    if (path === '/api/auth/v1/csrf') return success({ token: 'csrf', headerName: 'X-XSRF-TOKEN' });
    assert.equal(path, '/api/auth/v1/web/refresh');
    if (++refreshCalls === 1) throw new TypeError('네트워크 연결 실패');
    return success({ accessToken: 'restored', tokenType: 'Bearer' });
  });
  const session = await import('../web/src/lib/auth/webSession.ts?tab=restore');
  await Promise.all([session.restoreWebSession(), session.restoreWebSession()]);
  assert.equal(refreshCalls, 1);
  assert.equal(useWebSession.getState().restoring, false);
  assert.equal(useWebSession.getState().restoreError, '네트워크 연결 실패');
  await session.restoreWebSession();
  assert.equal(refreshCalls, 2);
  assert.equal(useWebSession.getState().accessToken, 'restored');
  assert.equal(useWebSession.getState().restoreError, null);
});

test('웹 로그아웃은 진행 중인 토큰 재발급이 끝난 뒤 쿠키를 지운다', async (t) => {
  installSharedLock();
  useWebSession.setState(useWebSession.getInitialState(), true);
  const refreshStarted = Promise.withResolvers();
  const finishRefresh = Promise.withResolvers();
  const paths = [];
  t.mock.method(globalThis, 'fetch', async (path, options) => {
    paths.push(path);
    if (path === '/api/auth/v1/csrf') return success({ token: 'csrf', headerName: 'X-XSRF-TOKEN' });
    if (path === '/api/auth/v1/web/refresh') {
      refreshStarted.resolve();
      await finishRefresh.promise;
      return success({ accessToken: 'refreshed-access' });
    }
    assert.equal(path, '/api/session/logout');
    assert.equal(options.headers['X-Careely-Logout'], '1');
    return new Response(null, { status: 204 });
  });

  const session = await import('../web/src/lib/auth/webSession.ts?tab=logout');
  const refreshing = session.refreshWeb();
  await refreshStarted.promise;
  const logout = session.logoutWeb();
  await new Promise(setImmediate);
  assert.equal(paths.at(-1), '/api/auth/v1/web/refresh');
  finishRefresh.resolve();
  await Promise.all([refreshing, logout]);

  await session.restoreWebSession();
  assert.equal(paths.at(-1), '/api/session/logout');
  assert.equal(useWebSession.getState().accessToken, null);
});

test('웹 로그아웃 경로는 전용 헤더를 확인하고 두 Refresh 쿠키를 만료한다', async () => {
  const { POST } = await import('../web/src/app/api/session/logout/route.ts');
  const url = 'http://localhost/api/session/logout';
  const blocked = POST(new Request(url, { method: 'POST' }));
  assert.equal(blocked.status, 403);
  assert.deepEqual(blocked.headers.getSetCookie(), []);

  const response = POST(new Request(url, { method: 'POST', headers: { 'X-Careely-Logout': '1' } }));
  assert.equal(response.status, 204);
  assert.deepEqual(response.headers.getSetCookie(), [
    'careely-refresh=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax',
    '__Host-careely-refresh=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None',
  ]);
});
