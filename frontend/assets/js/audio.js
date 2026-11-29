const STORAGE_KEY = 'tzs_sound_enabled';

const effects = {
  shot: [{ frequency: 520, duration: .07, type: 'square', volume: .035 }],
  powerShot: [
    { frequency: 390, duration: .11, type: 'sawtooth', volume: .045 },
    { frequency: 590, duration: .13, type: 'triangle', volume: .035, delay: .04 }
  ],
  hit: [{ frequency: 180, duration: .06, type: 'triangle', volume: .045 }],
  kill: [
    { frequency: 360, duration: .1, type: 'triangle', volume: .055 },
    { frequency: 540, duration: .13, type: 'triangle', volume: .04, delay: .07 }
  ],
  damage: [
    { frequency: 220, duration: .16, type: 'sawtooth', volume: .07 },
    { frequency: 130, duration: .22, type: 'sawtooth', volume: .05, delay: .08 }
  ],
  pickup: [
    { frequency: 520, duration: .1, type: 'sine', volume: .06 },
    { frequency: 780, duration: .16, type: 'sine', volume: .05, delay: .08 }
  ],
  wave: [
    { frequency: 440, duration: .12, type: 'triangle', volume: .05 },
    { frequency: 660, duration: .16, type: 'triangle', volume: .05, delay: .1 },
    { frequency: 880, duration: .2, type: 'triangle', volume: .045, delay: .2 }
  ],
  correct: [
    { frequency: 660, duration: .12, type: 'sine', volume: .055 },
    { frequency: 880, duration: .2, type: 'sine', volume: .05, delay: .1 }
  ],
  incorrect: [
    { frequency: 240, duration: .16, type: 'triangle', volume: .05 },
    { frequency: 185, duration: .2, type: 'triangle', volume: .045, delay: .1 }
  ],
  gameOver: [
    { frequency: 392, duration: .2, type: 'triangle', volume: .06 },
    { frequency: 330, duration: .24, type: 'triangle', volume: .055, delay: .18 },
    { frequency: 262, duration: .38, type: 'triangle', volume: .05, delay: .4 }
  ]
};

let audioContext = null;
let enabled = readPreference();
const lastPlayed = new Map();

function readPreference() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'false';
  } catch {
    return true;
  }
}

function savePreference() {
  try {
    localStorage.setItem(STORAGE_KEY, String(enabled));
  } catch {}
}

function getAudioContext() {
  if (audioContext) {
    return audioContext;
  }

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;

  if (!AudioContextClass) {
    return null;
  }

  try {
    audioContext = new AudioContextClass();
    return audioContext;
  } catch {
    return null;
  }
}

export function unlockAudio() {
  if (!enabled) {
    return;
  }

  const context = getAudioContext();

  if (context?.state === 'suspended') {
    context.resume().catch(() => {});
  }
}

export function playSound(name) {
  if (!enabled || !effects[name]) {
    return;
  }

  const now = performance.now();
  const minimumGap = name === 'hit' ? 45 : name === 'shot' ? 90 : 0;

  if (now - (lastPlayed.get(name) || 0) < minimumGap) {
    return;
  }

  lastPlayed.set(name, now);

  try {
    const context = getAudioContext();

    if (!context) {
      return;
    }

    if (context.state === 'suspended') {
      context.resume().catch(() => {});
    }

    const startAt = context.currentTime;

    for (const note of effects[name]) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const startsAt = startAt + (note.delay || 0);
      const endsAt = startsAt + note.duration;

      oscillator.type = note.type;
      oscillator.frequency.setValueAtTime(note.frequency, startsAt);
      gain.gain.setValueAtTime(.0001, startsAt);
      gain.gain.linearRampToValueAtTime(note.volume, startsAt + .01);
      gain.gain.exponentialRampToValueAtTime(.0001, endsAt);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(startsAt);
      oscillator.stop(endsAt + .01);
    }
  } catch {}
}

export function toggleSound() {
  enabled = !enabled;
  savePreference();
  unlockAudio();
  return enabled;
}

export function isSoundEnabled() {
  return enabled;
}