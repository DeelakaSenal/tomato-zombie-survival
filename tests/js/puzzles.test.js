import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { getPuzzle, normalize } from '../../frontend/assets/js/puzzles.js';

const originalFetch = globalThis.fetch;
const originalWindow = globalThis.window;
const originalCustomEvent = globalThis.CustomEvent;
const originalRandom = Math.random;
const originalWarn = console.warn;

afterEach(() => {
  globalThis.fetch = originalFetch;
  globalThis.window = originalWindow;
  globalThis.CustomEvent = originalCustomEvent;
  Math.random = originalRandom;
  console.warn = originalWarn;
});

test('normalize maps the Banana API payload to the game puzzle shape', () => {
  assert.deepEqual(normalize({ question: 'aW1hZ2U=', solution: '12' }), {
    image: 'data:image/png;base64,aW1hZ2U=',
    question: '',
    answer: 12,
    source: 'Banana API'
  });
});

test('normalize rejects missing question data and non-finite solutions', () => {
  assert.throws(() => normalize({ solution: 2 }), /Unexpected Banana API response/);
  assert.throws(() => normalize({ question: 'image', solution: 'not-a-number' }), /Unexpected Banana API response/);
  assert.throws(() => normalize({ question: 'image', solution: Infinity }), /Unexpected Banana API response/);
});

test('getPuzzle returns normalized service data and dispatches its source event', async () => {
  const events = [];
  globalThis.window = { dispatchEvent: (event) => events.push(event) };
  globalThis.CustomEvent = class {
    constructor(type, options) {
      this.type = type;
      this.detail = options.detail;
    }
  };
  globalThis.fetch = async (url, options) => {
    assert.match(url, /marcconrad\.com\/uob\/banana\/api\.php/);
    assert.equal(options.method, 'GET');
    assert.equal(options.headers.Accept, 'application/json');
    return {
      ok: true,
      json: async () => ({ question: 'cG5n', solution: 9 })
    };
  };

  const puzzle = await getPuzzle();

  assert.equal(puzzle.answer, 9);
  assert.equal(puzzle.image, 'data:image/png;base64,cG5n');
  assert.deepEqual(
    events.map(({ type, detail }) => ({ type, detail })),
    [{ type: 'puzzle:loaded', detail: { source: 'Banana API' } }]
  );
});

test('getPuzzle falls back to a deterministic local puzzle when the service fails', async () => {
  globalThis.fetch = async () => ({ ok: false, status: 503 });
  Math.random = () => 0;
  console.warn = () => {};

  const puzzle = await getPuzzle();

  assert.equal(puzzle.answer, 10);
  assert.equal(puzzle.image, null);
  assert.equal(puzzle.source, 'Local fallback puzzle');
});
