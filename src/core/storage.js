const KEY = 'duo_arena_state_v1';

const DEFAULTS = {
  sound: true,
  haptics: true,
  flipP2: false,
  wins: { red: 0, blue: 0 },
  gamesPlayed: {},
};

let state = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return structuredClone(DEFAULTS);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULTS),
      ...parsed,
      wins: { ...DEFAULTS.wins, ...(parsed.wins || {}) },
      gamesPlayed: { ...(parsed.gamesPlayed || {}) },
    };
  } catch {
    return structuredClone(DEFAULTS);
  }
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in private mode
  }
}

export const storage = {
  get: () => state,
  setSound(v) { state.sound = !!v; save(); },
  setHaptics(v) { state.haptics = !!v; save(); },
  setFlipP2(v) { state.flipP2 = !!v; save(); },
  recordWin(winner, gameId) {
    if (winner === 'red' || winner === 'blue') {
      state.wins[winner] = (state.wins[winner] || 0) + 1;
    }
    if (gameId) {
      state.gamesPlayed[gameId] = (state.gamesPlayed[gameId] || 0) + 1;
    }
    save();
  },
  resetStats() {
    state.wins = { red: 0, blue: 0 };
    state.gamesPlayed = {};
    save();
  },
};
