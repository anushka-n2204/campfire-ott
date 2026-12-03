const state = {
  profiles: [],
  moods: [],
  catalog: [],
  roomCode: new URLSearchParams(location.search).get('room') || 'FIRE-42',
  profileId: 'maya',
  mood: 'cozy',
  room: null,
  ws: null
};

const els = {
  status: document.getElementById('companion-status'),
  joinForm: document.getElementById('join-form'),
  roomInput: document.getElementById('mobile-room-input'),
  profileSelect: document.getElementById('mobile-profile-select'),
  moodGrid: document.getElementById('mobile-mood-grid'),
  playBtn: document.getElementById('mobile-play-btn'),
  nowPlaying: document.getElementById('mobile-now-playing'),
  groupPicks: document.getElementById('mobile-group-picks'),
  chatList: document.getElementById('mobile-chat-list'),
  chatForm: document.getElementById('mobile-chat-form'),
  chatInput: document.getElementById('mobile-chat-input')
};

function currentProfile() {
  return state.profiles.find((p) => p.id === state.profileId) || state.profiles[0];
}

function sendWs(payload) {
  if (state.ws && state.ws.readyState === WebSocket.OPEN) {
    state.ws.send(JSON.stringify({ roomCode: state.roomCode, ...payload }));
  }
}

function renderProfiles() {
  els.profileSelect.replaceChildren();
  for (const p of state.profiles) {
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = `${p.avatar} ${p.name}`;
    els.profileSelect.appendChild(opt);
  }
  els.profileSelect.value = state.profileId;
}

function renderMoods() {
  els.moodGrid.replaceChildren();
  for (const m of state.moods) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `mood-chip${state.mood === m.id ? ' active' : ''}`;
    btn.textContent = `${m.icon} ${m.label}`;
    btn.addEventListener('click', () => {
      state.mood = m.id;
      renderMoods();
      sendWs({ type: 'set_mood', profileId: state.profileId, mood: m.id });
    });
    els.moodGrid.appendChild(btn);
  }
}

function renderRoom() {
  if (!state.room) return;
  els.status.textContent = `Synced to ${state.room.code} • ${state.room.participants.length} viewers`;

  const activeTitle = state.catalog.find((t) => t.id === state.room.playback.titleId);
  if (activeTitle) {
    els.nowPlaying.textContent = `${state.room.playback.playing ? '▶' : '⏸'} ${activeTitle.title}`;
  }

  els.groupPicks.replaceChildren();
  for (const rec of (state.room.groupRecommendations || []).slice(0, 5)) {
    const li = document.createElement('li');
    li.className = 'pick-item';

    const left = document.createElement('div');
    left.className = 'pick-left';

    const logo = document.createElement('img');
    logo.className = 'pick-logo';
    logo.src = rec.platformInfo.logoUrl || `/logos/${rec.platformInfo.id}.svg`;
    logo.alt = '';
    logo.width = 28;
    logo.height = 18;

    const info = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = rec.title.title;
    const meta = document.createElement('span');
    meta.className = 'pick-meta';
    meta.textContent = `${rec.platformInfo.name} • ${rec.totalScore}% group match`;
    info.append(title, meta);
    left.append(logo, info);

    const voteCount = (state.room.votes?.[rec.title.id] || []).length;
    const voteBtn = document.createElement('button');
    voteBtn.type = 'button';
    voteBtn.className = 'secondary-btn';
    voteBtn.textContent = `🗳️ ${voteCount}`;
    voteBtn.addEventListener('click', () => {
      sendWs({ type: 'vote_title', titleId: rec.title.id, profileId: state.profileId });
    });

    li.append(left, voteBtn);
    els.groupPicks.appendChild(li);
  }

  renderChat(state.room.chat || []);
}

function renderChat(messages) {
  els.chatList.replaceChildren();
  for (const msg of messages) {
    const li = document.createElement('li');
    li.className = 'chat-item';
    const strong = document.createElement('strong');
    strong.textContent = `${msg.senderAvatar} ${msg.senderName}: `;
    li.append(strong, document.createTextNode(msg.text));
    els.chatList.appendChild(li);
  }
  els.chatList.scrollTop = els.chatList.scrollHeight;
}

function connectWs() {
  if (state.ws) state.ws.close();
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const ws = new WebSocket(`${proto}//${location.host}/ws?room=${encodeURIComponent(state.roomCode)}`);
  state.ws = ws;

  ws.addEventListener('open', () => {
    ws.send(JSON.stringify({
      type: 'join_room',
      roomCode: state.roomCode,
      profileId: state.profileId,
      mood: state.mood
    }));
  });

  ws.addEventListener('message', (event) => {
    const msg = JSON.parse(event.data);
    if (msg.type === 'room_state') {
      state.room = msg.room;
      renderRoom();
    } else if (msg.type === 'chat_message' && state.room) {
      state.room.chat.push(msg.message);
      renderChat(state.room.chat);
    }
  });
}

function wireEvents() {
  els.joinForm.addEventListener('submit', (e) => {
    e.preventDefault();
    state.roomCode = els.roomInput.value.trim().toUpperCase() || 'FIRE-42';
    state.profileId = els.profileSelect.value;
    connectWs();
  });

  document.querySelectorAll('.remote-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = currentProfile();
      sendWs({ type: 'remote_nav', direction: btn.dataset.dir, senderName: p?.name || 'Phone' });
    });
  });

  els.playBtn.addEventListener('click', () => {
    const isPlaying = state.room?.playback?.playing;
    sendWs({ type: 'playback_control', action: isPlaying ? 'pause' : 'play' });
  });

  document.querySelectorAll('.react-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = currentProfile();
      sendWs({ type: 'send_reaction', emoji: btn.dataset.emoji, senderName: p?.name || 'Friend', senderAvatar: p?.avatar || '🍿' });
    });
  });

  els.chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = els.chatInput.value.trim();
    if (!text) return;
    const p = currentProfile();
    sendWs({ type: 'send_chat', text, senderName: p?.name || 'Friend', senderAvatar: p?.avatar || '🍿' });
    els.chatInput.value = '';
  });
}

async function init() {
  const res = await fetch('/api/bootstrap');
  const data = await res.json();
  state.profiles = data.profiles;
  state.moods = data.moods;
  state.catalog = data.catalog;

  // Pick a distinct default guest profile for second-screen demo
  if (state.profiles.some((p) => p.id === 'maya')) {
    state.profileId = 'maya';
  } else if (state.profiles[0]) {
    state.profileId = state.profiles[0].id;
  }

  els.roomInput.value = state.roomCode;
  renderProfiles();
  renderMoods();
  wireEvents();
  connectWs();
}

init();
