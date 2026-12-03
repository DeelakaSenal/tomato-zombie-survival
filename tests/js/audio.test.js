import assert from 'node:assert/strict';
import { test } from 'node:test';

const values = new Map();
globalThis.localStorage = {
  getItem: (key) => values.get(key) ?? null,
  setItem: (key, value) => values.set(key, value)
};

let oscillatorCount = 0;
let resumeCount = 0;
const audioContext = {
  state: 'running',
  currentTime: 1,
  destination: {},
  createOscillator() {
    oscillatorCount++;
    return {
      frequency: { setValueAtTime() {} },
      connect() {},
      start() {},
      stop() {}
    };
  },
  createGain() {
    return {
      gain: {
        setValueAtTime() {},
        linearRampToValueAtTime() {},
        exponentialRampToValueAtTime() {}
      },
      connect() {}
    };
  },
  resume() {
    resumeCount++;
    this.state = 'running';
    return Promise.resolve();
  }
};

globalThis.window = {
  AudioContext: class {
    constructor() {
      return audioContext;
    }
  }
};

const { isSoundEnabled, playSound, toggleSound, unlockAudio } =
  await import('../../frontend/assets/js/audio.js');

test('sound defaults to enabled when no preference is stored', () => {
  assert.equal(isSoundEnabled(), true);
});

test('playSound ignores unknown effects and synthesizes known effects', () => {
  playSound('not-an-effect');
  assert.equal(oscillatorCount, 0);

  playSound('wave');
  assert.equal(oscillatorCount, 3);
});

test('toggleSound persists preference and muted playback is silent', () => {
  assert.equal(toggleSound(), false);
  assert.equal(values.get('tzs_sound_enabled'), 'false');

  const before = oscillatorCount;
  playSound('wave');
  assert.equal(oscillatorCount, before);

  assert.equal(toggleSound(), true);
  assert.equal(values.get('tzs_sound_enabled'), 'true');
});

test('unlockAudio resumes a suspended audio context', () => {
  audioContext.state = 'suspended';
  unlockAudio();
  assert.equal(audioContext.state, 'running');
  assert.equal(resumeCount, 1);
});
