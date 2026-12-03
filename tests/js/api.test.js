import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import {
  apiRequest,
  getCurrentPlayer,
  getLeaderboard,
  loginPlayer,
  logoutPlayer,
  registerPlayer,
  saveGameScore,
  verifyPlayerEmail
} from '../../frontend/assets/js/api.js';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

function makeResponse({ ok = true, status = 200, contentType = 'application/json', data = { success: true } } = {}) {
  return {
    ok,
    status,
    headers: { get: () => contentType },
    json: async () => data
  };
}

test('apiRequest sends same-origin JSON requests and returns parsed data', async () => {
  let request;
  globalThis.fetch = async (...args) => {
    request = args;
    return makeResponse({ data: { success: true, value: 7 } });
  };

  const result = await apiRequest('scores/example.php', {
    method: 'POST',
    headers: { 'X-Request-ID': 'unit-test' },
    body: JSON.stringify({ score: 7 })
  });

  assert.deepEqual(result, { success: true, value: 7 });
  assert.equal(request[0], '../backend/api/scores/example.php');
  assert.deepEqual(request[1], {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Request-ID': 'unit-test'
    },
    credentials: 'same-origin',
    body: JSON.stringify({ score: 7 })
  });
});

test('apiRequest rejects non-JSON responses', async () => {
  globalThis.fetch = async () => makeResponse({ contentType: 'text/html' });

  await assert.rejects(
    apiRequest('auth/me.php'),
    /The server returned an unexpected response/
  );
});

test('apiRequest uses server error details and falls back to HTTP status', async (context) => {
  const failures = [
    { data: { message: 'Please log in.' }, expected: 'Please log in.' },
    { data: { error: 'Access denied.' }, expected: 'Access denied.' },
    { data: {}, expected: 'Request failed (503)' }
  ];

  for (const failure of failures) {
    await context.test(failure.expected, async () => {
      globalThis.fetch = async () => makeResponse({
        ok: false,
        status: 503,
        data: failure.data
      });

      await assert.rejects(apiRequest('auth/me.php'), new Error(failure.expected));
    });
  }
});

const endpointCases = [
  ['registerPlayer', registerPlayer, 'auth/register.php', { name: 'Tomato' }, 'POST'],
  ['loginPlayer', loginPlayer, 'auth/login.php', { email: 'tomato@example.com' }, 'POST'],
  ['verifyPlayerEmail', verifyPlayerEmail, 'auth/verify-email.php', 'token-1', 'POST'],
  ['getCurrentPlayer', getCurrentPlayer, 'auth/me.php', undefined, undefined],
  ['logoutPlayer', logoutPlayer, 'auth/logout.php', undefined, 'POST'],
  ['saveGameScore', saveGameScore, 'scores/save.php', { score: 10 }, 'POST'],
  ['getLeaderboard', getLeaderboard, 'scores/leaderboard.php', undefined, undefined]
];

for (const [name, requestFunction, endpoint, payload, method] of endpointCases) {
  test(`${name} targets its endpoint with the expected request`, async () => {
    let request;
    globalThis.fetch = async (...args) => {
      request = args;
      return makeResponse();
    };

    if (name === 'verifyPlayerEmail') {
      await requestFunction(payload);
    } else if (payload === undefined) {
      await requestFunction();
    } else {
      await requestFunction(payload);
    }

    assert.equal(request[0], `../backend/api/${endpoint}`);
    assert.equal(request[1].method, method);
    if (payload !== undefined) {
      const expectedBody = name === 'verifyPlayerEmail' ? { token: payload } : payload;
      assert.equal(request[1].body, JSON.stringify(expectedBody));
    }
  });
}
