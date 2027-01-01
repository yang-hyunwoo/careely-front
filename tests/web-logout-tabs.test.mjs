import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { apiRequest } from '../web/src/lib/api/client.ts';
import { ApiError } from '../web/src/lib/api/apiResponse.ts';
import { withWebSessionCookieLock } from '../web/src/lib/auth/webRefreshLock.ts';
import { test } from 'node:test';

function success(data) {
  return Response.json({ resultCode: 'SUCCESS', message: '완료', data });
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

test('다른 탭에서 쿠키를 지우면 현재 토큰과 대기 중인 복구가 살아나지 않는다', async (t) => {
  installSharedLock();
  const requireWeb = createRequire(new URL('../web/package.json', import.meta.url));
  const ts = requireWeb('typescript');
  const source = readFileSync(
    new URL('../web/src/lib/auth/webSession.ts', import.meta.url),
    'utf8',
  );
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  });
  let marker = null;
  const listeners = [];

  function createTab() {
    let state = {
      accessToken: null,
      expired: false,
      revision: 0,
      restoring: true,
      restoreError: null,
    };
    const useWebSession = {
      getState: () => state,
      setState: (update) => {
        state = { ...state, ...(typeof update === 'function' ? update(state) : update) };
      },
    };
    const modules = {
      '../api/client': { apiRequest },
      '../api/apiResponse': { ApiError },
      './webRefreshLock': { withWebSessionCookieLock },
      './webSessionStore': { useWebSession },
    };
    const exports = {};
    runInNewContext(outputText, {
      exports,
      require: (specifier) => modules[specifier],
      fetch: (...args) => globalThis.fetch(...args),
      window: {
        crypto: globalThis.crypto,
        localStorage: {
          getItem: () => marker,
          setItem(key, value) {
            assert.equal(key, 'careely.web.logout');
            marker = value;
          },
        },
        addEventListener(type, listener) {
          assert.equal(type, 'storage');
          listeners.push(listener);
        },
      },
    });
    return { ...exports, getState: useWebSession.getState };
  }

  const origin = createTab();
  const active = createTab();
  const waiting = createTab();
  const refreshStarted = Promise.withResolvers();
  const finishRefresh = Promise.withResolvers();
  const finishLogout = Promise.withResolvers();
  let refreshCalls = 0;
  t.mock.method(globalThis, 'fetch', async (path) => {
    if (path === '/api/auth/v1/csrf') return success({ token: 'csrf', headerName: 'X-XSRF-TOKEN' });
    if (path === '/api/auth/v1/web/login') return success({ accessToken: 'new-login' });
    if (path === '/api/session/logout') {
      await finishLogout.promise;
      return new Response(null, { status: 204 });
    }
    assert.equal(path, '/api/auth/v1/web/refresh');
    refreshCalls++;
    refreshStarted.resolve();
    await finishRefresh.promise;
    return success({ accessToken: 'active-tab-access' });
  });

  const activeRefresh = active.refreshWeb();
  await refreshStarted.promise;
  const logout = origin.logoutWeb();
  const restore = waiting.restoreWebSession();
  finishRefresh.resolve();
  try {
    await activeRefresh;
    assert.equal(active.getWebAccessToken(), 'active-tab-access');
    assert.equal(origin.getWebAccessToken(), null);
  } finally {
    finishLogout.resolve();
  }
  await Promise.all([logout, restore]);
  assert.equal(refreshCalls, 1);
  assert.equal(waiting.getWebAccessToken(), null);

  assert.equal(active.getState().accessToken, 'active-tab-access');

  // Deliver browser notifications only after the queued lock callback has run.
  for (const listener of listeners) listener({ key: 'careely.web.logout' });
  assert.equal(active.getState().accessToken, null);
  assert.equal(origin.getWebAccessToken(), null);
  await Promise.all([active.restoreWebSession(), waiting.restoreWebSession()]);
  assert.equal(refreshCalls, 1);

  await active.loginWeb({ email: 'user@example.com', password: 'test-password' });
  for (const listener of listeners) listener({ key: 'careely.web.logout' });
  assert.equal(active.getWebAccessToken(), 'new-login');
});
