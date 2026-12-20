import { GAMES, getGameById } from './registry.js?v=4';
import { storage } from './core/storage.js?v=4';
import { audio, haptic } from './core/audio.js?v=4';
import { ads } from './core/ads.js?v=4';
import { online, generateRoomCode, getDefaultRelayUrl } from './core/online.js?v=4';
import { VFX } from './core/vfx.js?v=4';
import { InputManager } from './core/input.js?v=4';

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const canvas = $('#game-canvas');
const g = canvas.getContext('2d');
const vfx = new VFX();
const input = new InputManager(canvas);

const ALL_PLAYERS = ['red', 'blue', 'green', 'yellow'];

const state = {
  view: 'hub',
  filter: 'all',
  selectedGame: null,
  mode: '2p',          // '2p' | 'ai'
  playerCount: 2,      // 2 | 3 | 4 (for multiplayer: true games)
  onlineMaxPlayers: 2, // 2 | 3 | 4
  difficulty: 'medium', // 'easy' | 'medium' | 'hard'
  activeGame: null,
  activeGameMeta: null,
  scores: { red: 0, blue: 0, green: 0, yellow: 0 },
  paused: false,
  countingDown: false,
  finished: false,
  countdownTimer: null,
  rafId: null,
  lastTime: 0,
  stageW: 800,
  stageH: 500,
  cup: null, // { length, queue, index, wins:{red,blue}, mode, difficulty }
  cupSetup: { length: 3, mode: '2p', difficulty: 'medium' },
  onlineMode: false,
  turnToastTimer: null,
};

// ==================== INIT ====================
function init() {
  bindHubUI();
  bindModals();
  bindOnline();
  bindGlobalShortcuts();
  applySettingsUI();
  refreshTally();
  renderHubGrid();
  let preAdSound = null;
  ads.init({
    onAudioMute: (muted) => {
      if (muted) {
        preAdSound = storage.get().sound;
        if (preAdSound) storage.setSound(false);
      } else if (preAdSound !== null) {
        storage.setSound(preAdSound);
        preAdSound = null;
      }
      applySettingsUI();
    },
  });
  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('orientationchange', () => setTimeout(resizeCanvas, 120));
  document.addEventListener('pointerdown', () => audio.unlock(), { once: true });

  // Deep-link support: ?room=ABCD opens Join Room modal pre-filled
  const params = new URLSearchParams(window.location.search);
  const urlRoom = params.get('room');
  if (urlRoom && urlRoom.trim().length >= 4) {
    openOnlineModal('join', urlRoom.trim().toUpperCase().slice(0, 6));
  }
}

function toggleFullscreen() {
  const el = document.documentElement;
  if (!document.fullscreenElement) {
    (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el)?.catch?.(() => {});
  } else {
    (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)?.catch?.(() => {});
  }
}

function bindGlobalShortcuts() {
  window.addEventListener('keydown', (e) => {
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.repeat) return;

    if (e.code === 'KeyM') {
      storage.setSound(!storage.get().sound);
      applySettingsUI();
      showToast(storage.get().sound ? 'Sound ON' : 'Sound OFF');
      return;
    }

    if (state.view === 'match') {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (state.finished) return;
        e.preventDefault();
        if (state.paused) {
          resumeMatch();
        } else {
          audio.play('click');
          state.paused = true;
          ads.gameplayStop();
          $('#pause-sub').textContent = state.cup
            ? `Cup Match ${state.cup.index + 1} of ${state.cup.length}`
            : `${state.activeGameMeta?.title || 'Match'} in progress`;
          openModal('modal-pause');
        }
        return;
      }
      if (e.code === 'KeyR' && (state.paused || state.finished)) {
        e.preventDefault();
        closeModal('modal-pause');
        closeModal('modal-victory');
        restartMatch();
        return;
      }
      if ((e.code === 'Enter' || e.code === 'Space') && state.finished && !$('#modal-victory').classList.contains('hidden')) {
        e.preventDefault();
        $('#btn-vic-primary')?.click();
      }
    }
  });
}

function clearTouchControls() {
  const el = $('#touch-controls');
  if (!el) return;
  el.innerHTML = '';
  el.classList.add('hidden');
}

// Declarative touch control builder:
// renderTouchControls({ left: [...], right: [...] })
// Each item: { kind: 'dpad', color, keys: {up,left,down,right} } OR { kind: 'btn', label, code, color, action? }
function renderTouchControls(spec) {
  const el = $('#touch-controls');
  if (!el) return;
  clearTouchControls();
  if (!spec) return;
  // Show automatically on touch devices OR narrow viewports (< 768px)
  const shouldShow = input.isTouch || window.innerWidth < 768;
  if (!shouldShow) return;

  const makeBtn = (label, code, cls = '') => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `tc-btn ${cls}`.trim();
    btn.textContent = label;
    const press = (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      btn.setPointerCapture?.(ev.pointerId);
      btn.classList.add('pressed');
      input.setVirtualKey(code, true);
    };
    const release = (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      btn.classList.remove('pressed');
      input.setVirtualKey(code, false);
    };
    btn.addEventListener('pointerdown', press);
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('pointerleave', release);
    return btn;
  };

  const buildCluster = (items = []) => {
    const wrap = document.createElement('div');
    wrap.className = 'tc-cluster';
    for (const item of items) {
      if (item.kind === 'dpad') {
        const pad = document.createElement('div');
        pad.className = 'tc-dpad';
        pad.appendChild(makeBtn('▲', item.keys.up, `${item.color || ''} tc-up`));
        pad.appendChild(makeBtn('◀', item.keys.left, `${item.color || ''} tc-left`));
        pad.appendChild(makeBtn('▼', item.keys.down, `${item.color || ''} tc-down`));
        pad.appendChild(makeBtn('▶', item.keys.right, `${item.color || ''} tc-right`));
        wrap.appendChild(pad);
      } else if (item.kind === 'row') {
        const row = document.createElement('div');
        row.className = 'tc-row';
        for (const sub of item.buttons) {
          row.appendChild(makeBtn(sub.label, sub.code, `${sub.color || ''} ${sub.action ? 'action' : ''}`));
        }
        wrap.appendChild(row);
      } else if (item.kind === 'btn') {
        wrap.appendChild(makeBtn(item.label, item.code, `${item.color || ''} ${item.action ? 'action' : ''}`));
      }
    }
    return wrap;
  };

  if (spec.left?.length) el.appendChild(buildCluster(spec.left));
  else el.appendChild(document.createElement('div'));
  if (spec.right?.length) el.appendChild(buildCluster(spec.right));
  else el.appendChild(document.createElement('div'));

  el.classList.remove('hidden');
}

let toastTimer = null;
function showToast(msg) {
  const el = $('#app-toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2000);
}

function refreshTally() {
  const { wins } = storage.get();
  $('#tally-red').textContent = wins.red || 0;
  $('#tally-blue').textContent = wins.blue || 0;
}

function applySettingsUI() {
  const s = storage.get();
  $('#icon-sound-on').classList.toggle('hidden', !s.sound);
  $('#icon-sound-off').classList.toggle('hidden', s.sound);
  $('#set-sound-toggle').classList.toggle('on', s.sound);
  $('#set-haptic-toggle').classList.toggle('on', s.haptics);
  $('#set-flip-toggle').classList.toggle('on', s.flipP2);
  $('#hud-p2').classList.toggle('flipped', s.flipP2);
  const relayInput = $('#set-relay-url');
  if (relayInput) {
    try { relayInput.value = localStorage.getItem('duo_arena_relay_url') || ''; } catch {}
  }
}

function showView(name) {
  state.view = name;
  $('#view-hub').classList.toggle('active', name === 'hub');
  $('#view-match').classList.toggle('active', name === 'match');
  if (name === 'match') {
    requestAnimationFrame(resizeCanvas);
  }
}

function openModal(id) {
  $(`#${id}`).classList.remove('hidden');
}

function closeModal(id) {
  $(`#${id}`).classList.add('hidden');
}

// ==================== HUB ====================
function renderHubGrid() {
  const grid = $('#games-grid');
  const list = state.filter === 'all'
    ? GAMES
    : (state.filter === 'online'
      ? GAMES.filter((x) => x.online)
      : GAMES.filter((x) => x.category === state.filter));
  const played = storage.get().gamesPlayed || {};
  grid.innerHTML = list.map((game) => `
    <button class="game-card" data-game="${game.id}">
      <div class="card-art">
        ${game.art}
        ${game.online ? '<span class="online-chip">ONLINE</span>' : ''}
        <span class="card-chip">${game.category}</span>
      </div>
      <div class="card-body">
        <div class="card-title">${game.title}</div>
        <div class="card-desc">${game.desc}</div>
        <div class="card-footer">
          <span>${game.multiplayer ? '2-4P' : '2P'} • AI${game.online ? ' • 🌐' : ''}</span>
          <span class="card-meta">${played[game.id] ? `${played[game.id]} played` : game.goal}</span>
        </div>
      </div>
    </button>
  `).join('');

  $$('#games-grid .game-card').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.play('click');
      openPregame(btn.dataset.game);
    });
  });
}

function bindHubUI() {
  $$('.tabs .tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      audio.play('click');
      $$('.tabs .tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      state.filter = tab.dataset.cat;
      renderHubGrid();
    });
  });

  $('#btn-share')?.addEventListener('click', async () => {
    audio.play('click');
    const url = window.location.href;
    if (navigator.share) {
      try { await navigator.share({ title: 'DUO ARENA', text: 'Play 20 instant 2–4 player & online games!', url }); return; } catch {}
    }
    try { await navigator.clipboard.writeText(url); showToast('Game link copied!'); }
    catch { showToast('Share: ' + url); }
  });

  $('#btn-fullscreen-hub')?.addEventListener('click', () => {
    audio.play('click');
    toggleFullscreen();
  });

  $('#btn-fullscreen-match')?.addEventListener('click', () => {
    audio.play('click');
    toggleFullscreen();
  });

  $('#btn-sound').addEventListener('click', () => {
    storage.setSound(!storage.get().sound);
    applySettingsUI();
    audio.play('click');
  });

  $('#btn-settings').addEventListener('click', () => {
    audio.play('click');
    applySettingsUI();
    openModal('modal-settings');
  });

  $('#btn-open-cup').addEventListener('click', () => {
    audio.play('click');
    openModal('modal-cup');
  });

  $('#btn-open-online')?.addEventListener('click', () => {
    audio.play('click');
    openOnlineModal('create');
  });
}

// ==================== PREGAME & MODALS ====================
function openPregame(gameId) {
  const meta = getGameById(gameId);
  if (!meta) return;
  state.selectedGame = meta;
  $('#pg-hero').innerHTML = meta.art;
  $('#pg-title').textContent = meta.title;
  $('#pg-cat').textContent = meta.category.toUpperCase();
  $('#pg-desc').textContent = meta.desc;
  $('#pg-controls').innerHTML = meta.controls;
  $('#btn-pg-online')?.classList.toggle('hidden', !meta.online);
  $('#pg-count-wrap')?.classList.toggle('hidden', !meta.multiplayer);
  if (!meta.multiplayer) state.playerCount = 2;
  $$('#pg-count-pills .diff-pill').forEach((p) => p.classList.toggle('active', Number(p.dataset.count) === state.playerCount));
  syncPregameModeUI();
  openModal('modal-pregame');
}

function syncPregameModeUI() {
  $('#pg-mode-2p').classList.toggle('active', state.mode === '2p');
  $('#pg-mode-ai').classList.toggle('active', state.mode === 'ai');
  $('#pg-diff-wrap').classList.toggle('hidden', state.mode !== 'ai');
  $$('#pg-diff-wrap .diff-pill').forEach((p) => {
    p.classList.toggle('active', p.dataset.diff === state.difficulty);
  });
}

function bindModals() {
  // Generic close buttons/backdrops
  $$('[data-close]').forEach((el) => {
    el.addEventListener('click', () => {
      audio.play('click');
      closeModal(el.dataset.close);
    });
  });

  // Pregame controls
  $('#pg-mode-2p').addEventListener('click', () => {
    audio.play('click'); state.mode = '2p'; syncPregameModeUI();
  });
  $('#pg-mode-ai').addEventListener('click', () => {
    audio.play('click'); state.mode = 'ai'; syncPregameModeUI();
  });
  $$('#pg-diff-wrap .diff-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      audio.play('click'); state.difficulty = pill.dataset.diff; syncPregameModeUI();
    });
  });
  $$('#pg-count-pills .diff-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      audio.play('click');
      state.playerCount = Number(pill.dataset.count);
      $$('#pg-count-pills .diff-pill').forEach((x) => x.classList.toggle('active', x === pill));
    });
  });
  $('#btn-pg-play').addEventListener('click', () => {
    audio.play('click');
    closeModal('modal-pregame');
    state.cup = null;
    state.onlineMode = false;
    startMatch(state.selectedGame, state.mode, state.difficulty);
  });
  $('#btn-pg-online')?.addEventListener('click', () => {
    audio.play('click');
    closeModal('modal-pregame');
    openOnlineModal('create', null, state.selectedGame?.id);
  });

  // Cup setup controls
  $$('#cup-length-pills .diff-pill').forEach((p) => {
    p.addEventListener('click', () => {
      audio.play('click');
      state.cupSetup.length = Number(p.dataset.len);
      $$('#cup-length-pills .diff-pill').forEach((x) => x.classList.toggle('active', x === p));
    });
  });
  $$('#cup-mode-toggle .mode-btn').forEach((b) => {
    b.addEventListener('click', () => {
      audio.play('click');
      state.cupSetup.mode = b.dataset.mode;
      $$('#cup-mode-toggle .mode-btn').forEach((x) => x.classList.toggle('active', x === b));
      $('#cup-diff-wrap').classList.toggle('hidden', state.cupSetup.mode !== 'ai');
    });
  });
  $$('#cup-diff-pills .diff-pill').forEach((p) => {
    p.addEventListener('click', () => {
      audio.play('click');
      state.cupSetup.difficulty = p.dataset.diff;
      $$('#cup-diff-pills .diff-pill').forEach((x) => x.classList.toggle('active', x === p));
    });
  });
  $('#btn-cup-start').addEventListener('click', () => {
    audio.play('click');
    closeModal('modal-cup');
    startCupSeries();
  });

  // Match HUD buttons
  $('#btn-match-pause').addEventListener('click', () => {
    if (state.finished) return;
    audio.play('click');
    state.paused = true;
    ads.gameplayStop();
    $('#pause-sub').textContent = state.cup
      ? `Cup Match ${state.cup.index + 1} of ${state.cup.length}`
      : `${state.activeGameMeta?.title || 'Match'} in progress`;
    openModal('modal-pause');
  });
  $('#pause-backdrop').addEventListener('click', resumeMatch);
  $('#btn-pause-resume').addEventListener('click', () => { audio.play('click'); resumeMatch(); });
  $('#btn-pause-restart').addEventListener('click', () => {
    audio.play('click');
    closeModal('modal-pause');
    restartMatch();
  });
  $('#btn-pause-exit').addEventListener('click', () => {
    audio.play('click');
    closeModal('modal-pause');
    exitToHub();
  });
  $('#btn-match-restart').addEventListener('click', () => {
    audio.play('click');
    restartMatch();
  });

  // Settings
  $('#set-sound-toggle').addEventListener('click', () => {
    storage.setSound(!storage.get().sound);
    applySettingsUI();
    audio.play('click');
  });
  $('#set-haptic-toggle').addEventListener('click', () => {
    storage.setHaptics(!storage.get().haptics);
    applySettingsUI();
    haptic(18);
  });
  $('#set-flip-toggle').addEventListener('click', () => {
    storage.setFlipP2(!storage.get().flipP2);
    applySettingsUI();
    audio.play('click');
  });
  $('#set-reset-stats').addEventListener('click', () => {
    storage.resetStats();
    refreshTally();
    renderHubGrid();
    audio.play('click');
  });
  $('#set-relay-url')?.addEventListener('change', (e) => {
    const val = e.target.value.trim();
    try {
      if (val) localStorage.setItem('duo_arena_relay_url', val);
      else localStorage.removeItem('duo_arena_relay_url');
    } catch {}
    showToast(val ? 'Relay URL saved!' : 'Using default relay URL');
  });
}

// ==================== ONLINE ROOM-CODE MULTIPLAYER ====================
function updateOnlineHudPill() {
  const pill = $('#online-hud-pill');
  if (!pill) return;
  if (!state.onlineMode || !online.room) {
    pill.classList.add('hidden');
    return;
  }
  pill.classList.remove('hidden');
  const ping = online.pingMs ? ` · ${online.pingMs}ms` : '';
  const roleLabel = `YOU: ${(online.role || 'RED').toUpperCase()}`;
  pill.textContent = `ROOM ${online.room} · ${roleLabel}${ping}`;
}

function setOnlineError(msg) {
  const el = $('#online-error');
  if (!el) return;
  if (!msg) { el.classList.add('hidden'); el.textContent = ''; return; }
  el.textContent = msg;
  el.classList.remove('hidden');
}

function switchOnlineTab(tab) {
  $('#otab-create').classList.toggle('active', tab === 'create');
  $('#otab-join').classList.toggle('active', tab === 'join');
  $('#online-panel-create').classList.toggle('hidden', tab !== 'create');
  $('#online-panel-join').classList.toggle('hidden', tab !== 'join');
  setOnlineError('');
}

function openOnlineModal(tab = 'create', prefillCode = null, preselectGame = null) {
  const sel = $('#online-game-select');
  const onlineGames = GAMES.filter((gm) => gm.online);
  sel.innerHTML = onlineGames.map((gm) => `<option value="${gm.id}">${gm.title} (${gm.category.toUpperCase()})</option>`).join('');
  if (preselectGame && onlineGames.some((gm) => gm.id === preselectGame)) {
    sel.value = preselectGame;
  }
  const syncMaxWrap = () => {
    const gm = getGameById(sel.value);
    $('#online-max-wrap')?.classList.toggle('hidden', !gm?.multiplayer);
    if (!gm?.multiplayer) state.onlineMaxPlayers = 2;
    $$('#online-max-pills .diff-pill').forEach((p) => p.classList.toggle('active', Number(p.dataset.max) === state.onlineMaxPlayers));
  };
  syncMaxWrap();
  $('#online-relay-label').textContent = getDefaultRelayUrl();
  $('#online-host-lobby').classList.add('hidden');
  $('#btn-online-create').classList.remove('hidden');
  $('#btn-online-start').classList.add('hidden');
  $('#online-host-status').textContent = 'Waiting for friend to join...';
  $('#online-host-status').classList.remove('ready');
  $('#online-join-status').textContent = '';
  $('#online-join-input').value = prefillCode || '';
  switchOnlineTab(tab);
  openModal('modal-online');
}

function closeOnlineModal(keepConnection = false) {
  closeModal('modal-online');
  if (!keepConnection && !state.onlineMode) {
    online.disconnect();
  }
}

function bindOnline() {
  $('#online-backdrop')?.addEventListener('click', () => closeOnlineModal(false));
  $('#btn-online-close')?.addEventListener('click', () => { audio.play('click'); closeOnlineModal(false); });
  $('#otab-create')?.addEventListener('click', () => { audio.play('click'); switchOnlineTab('create'); });
  $('#otab-join')?.addEventListener('click', () => { audio.play('click'); switchOnlineTab('join'); });

  $('#online-game-select')?.addEventListener('change', (e) => {
    const gm = getGameById(e.target.value);
    $('#online-max-wrap')?.classList.toggle('hidden', !gm?.multiplayer);
    if (!gm?.multiplayer) state.onlineMaxPlayers = 2;
    $$('#online-max-pills .diff-pill').forEach((p) => p.classList.toggle('active', Number(p.dataset.max) === state.onlineMaxPlayers));
    if (online.connected && online.role === 'red') {
      online.send('select_game', { gameId: e.target.value, maxPlayers: state.onlineMaxPlayers });
    }
  });

  $$('#online-max-pills .diff-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      audio.play('click');
      state.onlineMaxPlayers = Number(pill.dataset.max);
      $$('#online-max-pills .diff-pill').forEach((x) => x.classList.toggle('active', x === pill));
      if (online.connected && online.role === 'red') {
        online.send('select_game', { gameId: $('#online-game-select').value, maxPlayers: state.onlineMaxPlayers });
      }
    });
  });

  $('#btn-online-create')?.addEventListener('click', async () => {
    audio.play('click');
    setOnlineError('');
    const code = generateRoomCode();
    const selGame = $('#online-game-select').value;
    const gm = getGameById(selGame);
    const maxP = gm?.multiplayer ? state.onlineMaxPlayers : 2;
    $('#btn-online-create').disabled = true;
    try {
      await online.connect(code, getDefaultRelayUrl(), maxP);
      online.send('select_game', { gameId: selGame, maxPlayers: maxP });
      $('#online-room-code').textContent = online.room;
      $('#online-host-lobby').classList.remove('hidden');
      $('#btn-online-create').classList.add('hidden');
      $('#online-host-status').textContent = `Waiting for players (1/${maxP})...`;
      $('#online-host-status').classList.remove('ready');
    } catch (err) {
      setOnlineError(err.message || 'Could not create room.');
    } finally {
      $('#btn-online-create').disabled = false;
    }
  });

  $('#btn-online-copy')?.addEventListener('click', async () => {
    audio.play('click');
    if (!online.room) return;
    const base = `${window.location.origin}${window.location.pathname}`;
    const invite = ads.inviteLink({ room: online.room }) || `${base}?room=${online.room}`;
    try {
      await navigator.clipboard.writeText(invite);
      showToast(`Invite link copied! (${online.room})`);
    } catch {
      showToast(`Room code: ${online.room}`);
    }
  });

  $('#btn-online-start')?.addEventListener('click', () => {
    audio.play('click');
    const gameId = $('#online-game-select').value;
    const gm = getGameById(gameId);
    const seed = Math.floor(Math.random() * 1e9);
    const count = gm?.multiplayer ? Math.max(2, online.players) : 2;
    online.send('start_match', { gameId, seed, playerCount: count });
    launchOnlineMatch(gameId, seed, count);
  });

  $('#online-join-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      $('#btn-online-join')?.click();
    }
  });

  $('#btn-online-join')?.addEventListener('click', async () => {
    audio.play('click');
    setOnlineError('');
    const code = ($('#online-join-input').value || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length < 4) {
      setOnlineError('Please enter a 4-letter room code.');
      return;
    }
    $('#online-join-status').textContent = 'Connecting...';
    $('#online-join-status').classList.remove('ready');
    $('#btn-online-join').disabled = true;
    try {
      const msg = await online.connect(code, getDefaultRelayUrl(), 4, { isJoin: true });
      $('#online-join-status').textContent = `Joined as ${msg.role.toUpperCase()}! Waiting for host (${msg.players}/${msg.maxPlayers})...`;
      $('#online-join-status').classList.add('ready');
    } catch (err) {
      $('#online-join-status').textContent = '';
      setOnlineError(err.message || 'Could not join room.');
    } finally {
      $('#btn-online-join').disabled = false;
    }
  });

  // Global online events
  online.on('peer_joined', (msg) => {
    const count = msg.players || online.players || 2;
    const maxP = msg.maxPlayers || online.maxPlayers || 2;
    if (online.role === 'red') {
      const st = $('#online-host-status');
      st.textContent = `${count}/${maxP} players joined! Ready to start!`;
      st.classList.add('ready');
      $('#btn-online-start').classList.remove('hidden');
      audio.play('signal');
      showToast(`Player joined (${count}/${maxP})!`);
    } else if (online.role) {
      const jst = $('#online-join-status');
      if (jst) {
        jst.textContent = `Joined as ${online.role.toUpperCase()}! Waiting for host (${count}/${maxP})...`;
        jst.classList.add('ready');
      }
    }
  });

  online.on('start_match', (msg) => {
    launchOnlineMatch(msg.gameId, msg.seed || 42, msg.playerCount || 2);
  });

  online.on('rematch', (msg) => {
    closeModal('modal-victory');
    if (state.onlineMode && state.activeGameMeta) {
      launchOnlineMatch(state.activeGameMeta.id, msg.seed || 42, state.playerCount);
    }
  });

  online.on('peer_left', (msg) => {
    const count = msg?.players || online.players || 1;
    const maxP = online.maxPlayers || 2;
    if (state.onlineMode) {
      showToast('A player disconnected.');
    } else if (online.role === 'red') {
      const st = $('#online-host-status');
      if (count < 2) {
        st.textContent = `Waiting for players (${count}/${maxP})...`;
        st.classList.remove('ready');
        $('#btn-online-start').classList.add('hidden');
      } else {
        st.textContent = `${count}/${maxP} players joined! Ready to start!`;
        st.classList.add('ready');
      }
    } else if (online.role) {
      const jst = $('#online-join-status');
      if (jst) {
        jst.textContent = msg?.role === 'red'
          ? 'Host left the room.'
          : `Joined as ${online.role.toUpperCase()}! Waiting for host (${count}/${maxP})...`;
      }
    }
  });

  online.on('ping', () => updateOnlineHudPill());
}

function launchOnlineMatch(gameId, seed, playerCount = 2) {
  const meta = getGameById(gameId);
  if (!meta) return;
  state.cup = null;
  state.onlineMode = true;
  state.playerCount = meta.multiplayer ? Math.min(4, Math.max(2, playerCount)) : 2;
  closeOnlineModal(true);
  closeModal('modal-victory');
  startMatch(meta, '2p', 'medium', { onlineSeed: seed });
}

// ==================== CUP MODE ====================
function startCupSeries() {
  const pool = [...GAMES];
  // Fisher-Yates shuffle
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const len = Math.min(state.cupSetup.length, pool.length);
  state.cup = {
    length: len,
    queue: pool.slice(0, len),
    index: 0,
    wins: { red: 0, blue: 0 },
    mode: state.cupSetup.mode,
    difficulty: state.cupSetup.difficulty,
  };
  startMatch(state.cup.queue[0], state.cup.mode, state.cup.difficulty);
}

// ==================== MATCH ENGINE ====================
function resizeCanvas() {
  const wrap = $('#stage-wrap');
  const rect = wrap.getBoundingClientRect();
  const w = Math.max(300, Math.floor(rect.width));
  const h = Math.max(240, Math.floor(rect.height));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  state.stageW = w;
  state.stageH = h;
  if (state.activeGame?.onResize) {
    state.activeGame.onResize(w, h);
  }
}

function updateHUD() {
  const isMulti = state.activeGameMeta?.multiplayer && state.playerCount > 2;
  $('#hud-scoreboard-2p')?.classList.toggle('hidden', isMulti);
  $('#hud-scoreboard-4p')?.classList.toggle('hidden', !isMulti);

  if (isMulti) {
    for (const pl of ALL_PLAYERS) {
      const chip = $(`#hud4-${pl}`);
      const val = $(`#hud4-${pl}-s`);
      const show = ALL_PLAYERS.indexOf(pl) < state.playerCount;
      chip?.classList.toggle('hidden', !show);
      if (val) val.textContent = state.scores[pl] ?? 0;
    }
  } else {
    $('#hud-p1-score').textContent = state.scores.red ?? 0;
    $('#hud-p2-score').textContent = state.scores.blue ?? 0;
    $('#hud-p1-name').textContent = 'RED';
    $('#hud-p2-name').textContent = state.mode === 'ai' ? 'AI' : 'BLUE';
    if (state.activeGameMeta) {
      $('#hud-game-title').textContent = state.cup
        ? `CUP ${state.cup.index + 1}/${state.cup.length} · ${state.activeGameMeta.title.toUpperCase()}`
        : state.activeGameMeta.title.toUpperCase();
      $('#hud-goal').textContent = state.activeGameMeta.goal;
    }
  }
}

function setTurnIndicator(player) {
  $('#hud-p1')?.classList.toggle('active-turn', player === 'red');
  $('#hud-p2')?.classList.toggle('active-turn', player === 'blue');
  for (const pl of ALL_PLAYERS) {
    $(`#hud4-${pl}`)?.classList.toggle('active-turn', player === pl);
  }
  const toast = $('#turn-toast');
  clearTimeout(state.turnToastTimer);
  if (!player) {
    toast.classList.add('hidden');
    return;
  }
  const label = (player === 'blue' && state.mode === 'ai' && state.playerCount === 2)
    ? 'AI TURN'
    : `${player.toUpperCase()} TURN`;
  toast.textContent = label;
  toast.className = `turn-toast ${player}`;
  state.turnToastTimer = setTimeout(() => toast.classList.add('hidden'), 1200);
}

function startMatch(meta, mode, difficulty, opts = {}) {
  stopLoop();
  clearCountdown();
  online.clearGameListeners();
  if (state.activeGame?.destroy) state.activeGame.destroy();

  state.activeGameMeta = meta;
  state.activeGame = meta.module;
  state.mode = mode;
  state.difficulty = difficulty;
  state.scores = { red: 0, blue: 0, green: 0, yellow: 0 };
  if (!meta.multiplayer) state.playerCount = 2;
  const activePlayers = ALL_PLAYERS.slice(0, meta.multiplayer ? state.playerCount : 2);
  state.paused = false;
  state.finished = false;
  vfx.clear();
  clearTouchControls();

  showView('match');
  resizeCanvas();
  updateHUD();
  updateOnlineHudPill();
  setTurnIndicator(null);
  const useTouchHint = input.isTouch || window.innerWidth < 768;
  $('#control-hint-bar').textContent = state.onlineMode
    ? `Online Room ${online.room} · You are ${(online.role || 'red').toUpperCase()}`
    : (useTouchHint && meta.touchHint ? meta.touchHint : meta.hint);

  const onlineCtx = state.onlineMode && online.connected ? {
    room: online.room,
    role: online.role,
    isHost: online.role === 'red',
    seed: opts.onlineSeed || 42,
    send: (type, payload = {}) => online.send(type, payload),
    on: (type, fn) => online.on(type, fn),
  } : null;

  const ctx = {
    width: state.stageW,
    height: state.stageH,
    mode,
    playerCount: activePlayers.length,
    activePlayers,
    difficulty,
    isTouch: input.isTouch || window.innerWidth < 768,
    online: onlineCtx,
    input,
    vfx,
    setTouchControls: (spec) => renderTouchControls(spec),
    sound: (name) => audio.play(name),
    haptic: (ms) => haptic(ms),
    getSize: () => ({ w: state.stageW, h: state.stageH }),
    isActive: () => !state.paused && !state.countingDown && !state.finished,
    setScore: (red, blue) => {
      state.scores.red = red;
      state.scores.blue = blue;
      updateHUD();
    },
    setScores: (map) => {
      Object.assign(state.scores, map);
      updateHUD();
    },
    addScore: (player, delta = 1) => {
      state.scores[player] = (state.scores[player] || 0) + delta;
      updateHUD();
    },
    setTurn: (player) => setTurnIndicator(player),
    finish: (winner) => finishMatch(winner),
  };

  state.activeGame.init(ctx);
  beginCountdown();
  startLoop();
}

function restartMatch() {
  if (!state.activeGameMeta) return;
  if (state.onlineMode && online.connected) {
    const seed = Math.floor(Math.random() * 1e9);
    online.send('rematch', { seed });
    launchOnlineMatch(state.activeGameMeta.id, seed, state.playerCount);
    return;
  }
  startMatch(state.activeGameMeta, state.mode, state.difficulty);
}

function resumeMatch() {
  state.paused = false;
  closeModal('modal-pause');
  state.lastTime = performance.now();
  ads.gameplayStart();
}

function exitToHub() {
  ads.gameplayStop();
  stopLoop();
  clearCountdown();
  input.clearHandlers();
  online.clearGameListeners();
  if (state.onlineMode) {
    online.disconnect();
    state.onlineMode = false;
  }
  updateOnlineHudPill();
  clearTouchControls();
  if (state.activeGame?.destroy) state.activeGame.destroy();
  state.activeGame = null;
  state.activeGameMeta = null;
  state.cup = null;
  vfx.clear();
  closeModal('modal-victory');
  closeModal('modal-pause');
  refreshTally();
  renderHubGrid();
  showView('hub');
}

function beginCountdown() {
  state.countingDown = true;
  const overlay = $('#countdown-overlay');
  const numEl = $('#countdown-num');
  overlay.classList.remove('hidden');

  const steps = ['3', '2', '1', 'GO!'];
  let idx = 0;

  const tick = () => {
    const val = steps[idx];
    numEl.textContent = val;
    numEl.classList.toggle('go', val === 'GO!');
    // Retrigger animation
    numEl.style.animation = 'none';
    void numEl.offsetWidth;
    numEl.style.animation = '';
    audio.play(val === 'GO!' ? 'go' : 'countdown');

    if (idx === steps.length - 1) {
      state.countdownTimer = setTimeout(() => {
        overlay.classList.add('hidden');
        state.countingDown = false;
        ads.gameplayStart();
        if (state.activeGame?.onStart) state.activeGame.onStart();
      }, 420);
      return;
    }
    idx++;
    state.countdownTimer = setTimeout(tick, 580);
  };
  tick();
}

function clearCountdown() {
  clearTimeout(state.countdownTimer);
  state.countdownTimer = null;
  state.countingDown = false;
  $('#countdown-overlay').classList.add('hidden');
}

function startLoop() {
  stopLoop();
  state.lastTime = performance.now();
  const loop = (now) => {
    const rawDt = (now - state.lastTime) / 1000;
    state.lastTime = now;
    const dt = Math.min(rawDt, 0.05);

    if (!state.paused) {
      if (state.activeGame?.update) {
        state.activeGame.update(dt, !state.countingDown && !state.finished);
      }
      vfx.update(dt);
    }

    // Render frame
    g.save();
    g.clearRect(0, 0, state.stageW, state.stageH);
    vfx.applyShake(g);
    if (state.activeGame?.render) {
      state.activeGame.render(g, state.stageW, state.stageH);
    }
    vfx.render(g, state.stageW, state.stageH);
    g.restore();

    state.rafId = requestAnimationFrame(loop);
  };
  state.rafId = requestAnimationFrame(loop);
}

function stopLoop() {
  if (state.rafId) {
    cancelAnimationFrame(state.rafId);
    state.rafId = null;
  }
}

// ==================== VICTORY & CUP PROGRESSION ====================
function finishMatch(winner) {
  if (state.finished) return;
  state.finished = true;
  setTurnIndicator(null);
  audio.play('win');
  haptic(45);
  vfx.confetti(state.stageW, state.stageH, 68);
  storage.recordWin(winner, state.activeGameMeta?.id);
  refreshTally();
  ads.onMatchFinished();

  const card = $('#victory-card');
  card.classList.remove('red-win', 'blue-win', 'green-win', 'yellow-win', 'tie-win');

  const p2Label = state.mode === 'ai' ? 'AI' : 'BLUE';
  $('#vic-p1-name').textContent = 'RED';
  $('#vic-p2-name').textContent = p2Label;
  $('#vic-p1-score').textContent = state.scores.red;
  $('#vic-p2-score').textContent = state.scores.blue;
  $('#vic-score-row')?.classList.toggle('hidden', state.playerCount > 2);

  const cupBox = $('#cup-progress-box');
  const btnPrimary = $('#btn-vic-primary');
  const btnSecondary = $('#btn-vic-secondary');

  if (state.cup) {
    if (winner === 'red' || winner === 'blue') state.cup.wins[winner]++;
    cupBox.classList.remove('hidden');
    $('#cup-wins-red').textContent = state.cup.wins.red;
    $('#cup-wins-blue').textContent = state.cup.wins.blue;
    $('#cup-bar-red').style.width = `${(state.cup.wins.red / state.cup.length) * 100}%`;
    $('#cup-bar-blue').style.width = `${(state.cup.wins.blue / state.cup.length) * 100}%`;

    const isLast = state.cup.index + 1 >= state.cup.length;
    if (!isLast) {
      const nextGame = state.cup.queue[state.cup.index + 1];
      $('#vic-kicker').textContent = `CUP GAME ${state.cup.index + 1} OF ${state.cup.length}`;
      $('#vic-crown').textContent = winner === 'tie' ? '🤝' : '🏅';
      if (winner === 'red') { $('#vic-title').textContent = 'RED TAKES IT!'; card.classList.add('red-win'); }
      else if (winner === 'blue') { $('#vic-title').textContent = `${p2Label} TAKES IT!`; card.classList.add('blue-win'); }
      else { $('#vic-title').textContent = 'DRAW!'; card.classList.add('tie-win'); }
      $('#cup-next-info').textContent = `Next Up: ${nextGame.title}`;
      btnPrimary.textContent = `PLAY ${nextGame.title.toUpperCase()}`;
      btnPrimary.onclick = () => {
        audio.play('click');
        closeModal('modal-victory');
        state.cup.index++;
        startMatch(state.cup.queue[state.cup.index], state.cup.mode, state.cup.difficulty);
      };
      btnSecondary.textContent = 'Exit Cup';
      btnSecondary.onclick = () => { audio.play('click'); exitToHub(); };
    } else {
      // Cup Finale!
      const cr = state.cup.wins.red;
      const cb = state.cup.wins.blue;
      const champ = cr > cb ? 'red' : (cb > cr ? 'blue' : 'tie');
      $('#vic-kicker').textContent = 'CHAMPIONSHIP COMPLETE';
      $('#vic-crown').textContent = '🏆';
      if (champ === 'red') { $('#vic-title').textContent = 'RED WINS THE CUP!'; card.classList.add('red-win'); }
      else if (champ === 'blue') { $('#vic-title').textContent = `${p2Label} WINS THE CUP!`; card.classList.add('blue-win'); }
      else { $('#vic-title').textContent = 'CUP TIED!'; card.classList.add('tie-win'); }
      $('#cup-next-info').textContent = `Final Series Score: ${cr} – ${cb}`;
      btnPrimary.textContent = 'NEW CUP SERIES';
      btnPrimary.onclick = () => {
        audio.play('click');
        closeModal('modal-victory');
        startCupSeries();
      };
      btnSecondary.textContent = 'Back to Hub';
      btnSecondary.onclick = () => { audio.play('click'); exitToHub(); };
    }
  } else {
    cupBox.classList.add('hidden');
    $('#vic-kicker').textContent = state.activeGameMeta?.title.toUpperCase() || 'MATCH OVER';
    $('#vic-crown').textContent = winner === 'tie' ? '🤝' : '👑';
    if (winner === 'red') { $('#vic-title').textContent = 'RED WINS!'; card.classList.add('red-win'); }
    else if (winner === 'blue') { $('#vic-title').textContent = `${state.playerCount > 2 ? 'BLUE' : p2Label} WINS!`; card.classList.add('blue-win'); }
    else if (winner === 'green') { $('#vic-title').textContent = 'GREEN WINS!'; card.classList.add('green-win'); }
    else if (winner === 'yellow') { $('#vic-title').textContent = 'YELLOW WINS!'; card.classList.add('yellow-win'); }
    else { $('#vic-title').textContent = 'IT’S A TIE!'; card.classList.add('tie-win'); }
    btnPrimary.textContent = 'REMATCH';
    btnPrimary.onclick = () => {
      audio.play('click');
      closeModal('modal-victory');
      restartMatch();
    };
    btnSecondary.textContent = 'Back to Hub';
    btnSecondary.onclick = () => { audio.play('click'); exitToHub(); };
  }

  setTimeout(() => {
    if (state.finished && state.view === 'match') {
      openModal('modal-victory');
    }
  }, 560);
}

init();
