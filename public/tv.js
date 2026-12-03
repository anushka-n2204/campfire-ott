const state = {
  profiles: [],
  moods: [],
  platforms: {},
  catalog: [],
  activeProfileId: 'anushka',
  activeMood: 'curious',
  timeOfDay: 'evening',
  platformFilter: 'all',
  promptText: '',
  mode: 'group', // 'group' or 'solo'
  recommendations: [],
  selectedIndex: 0,
  roomCode: 'FIRE-42',
  room: null,
  ws: null,
  playbackTimer: null
};

const els = {
  profileSelect: document.getElementById('profile-select'),
  timeSelect: document.getElementById('time-select'),
  modeToggleBtn: document.getElementById('mode-toggle-btn'),
  modeToggleLabel: document.getElementById('mode-toggle-label'),
  companionLink: document.getElementById('companion-link'),
  roomCodeBadge: document.getElementById('room-code-badge'),
  sidebarRoomCode: document.getElementById('sidebar-room-code'),
  moodRail: document.getElementById('mood-rail'),
  platformRail: document.getElementById('platform-rail'),
  aiPromptForm: document.getElementById('ai-prompt-form'),
  aiPromptInput: document.getElementById('ai-prompt-input'),
  aiSourceBadge: document.getElementById('ai-source-badge'),
  aiSummaryText: document.getElementById('ai-summary-text'),
  heroPlatformBadge: document.getElementById('hero-platform-badge'),
  heroMatchBadge: document.getElementById('hero-match-badge'),
  heroSpecs: document.getElementById('hero-specs'),
  heroTitle: document.getElementById('hero-title'),
  heroTagline: document.getElementById('hero-tagline'),
  heroSynopsis: document.getElementById('hero-synopsis'),
  heroReasons: document.getElementById('hero-reasons'),
  barBehavior: document.getElementById('bar-behavior'),
  barMood: document.getElementById('bar-mood'),
  barTime: document.getElementById('bar-time'),
  valBehavior: document.getElementById('val-behavior'),
  valMood: document.getElementById('val-mood'),
  valTime: document.getElementById('val-time'),
  heroWatermark: document.getElementById('hero-watermark'),
  heroPosterTitle: document.getElementById('hero-poster-title'),
  heroPosterImg: document.getElementById('hero-poster-img'),
  heroWatchBtn: document.getElementById('hero-watch-btn'),
  heroVoteBtn: document.getElementById('hero-vote-btn'),
  heroLikeBtn: document.getElementById('hero-like-btn'),
  heroSkipBtn: document.getElementById('hero-skip-btn'),
  railHeading: document.getElementById('rail-heading'),
  recommendationRail: document.getElementById('recommendation-rail'),
  newRoomBtn: document.getElementById('new-room-btn'),
  wsStatus: document.getElementById('ws-status'),
  participantsList: document.getElementById('participants-list'),
  pollList: document.getElementById('poll-list'),
  chatFeed: document.getElementById('chat-feed'),
  tvChatForm: document.getElementById('tv-chat-form'),
  tvChatInput: document.getElementById('tv-chat-input'),
  playerDialog: document.getElementById('player-dialog'),
  playerOttBadge: document.getElementById('player-ott-badge'),
  playerDialogTitle: document.getElementById('player-dialog-title'),
  playerDeeplink: document.getElementById('player-deeplink'),
  playerSceneLabel: document.getElementById('player-scene-label'),
  playerSceneCaption: document.getElementById('player-scene-caption'),
  playerStageImg: document.getElementById('player-stage-img'),
  playerStatePill: document.getElementById('player-state-pill'),
  playerPlayToggle: document.getElementById('player-play-toggle'),
  playerBackBtn: document.getElementById('player-back-btn'),
  playerFwdBtn: document.getElementById('player-fwd-btn'),
  playerScrubber: document.getElementById('player-scrubber'),
  floatingReactionsLayer: document.getElementById('floating-reactions-layer'),
  playerChatOverlay: document.getElementById('player-chat-overlay')
};

function currentProfile() {
  return state.profiles.find((p) => p.id === state.activeProfileId) || state.profiles[0];
}

function sendWs(payload) {
  if (state.ws && state.ws.readyState === WebSocket.OPEN) {
    state.ws.send(JSON.stringify({ roomCode: state.roomCode, ...payload }));
  }
}

function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const m = String(Math.floor(s / 60)).padStart(2, '0');
  const rem = String(s % 60).padStart(2, '0');
  return `${m}:${rem}`;
}

function renderProfiles() {
  els.profileSelect.replaceChildren();
  for (const profile of state.profiles) {
    const opt = document.createElement('option');
    opt.value = profile.id;
    opt.textContent = `${profile.avatar} ${profile.name}`;
    els.profileSelect.appendChild(opt);
  }
  els.profileSelect.value = state.activeProfileId;
}

function renderMoods() {
  els.moodRail.replaceChildren();
  for (const mood of state.moods) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `chip-btn${state.activeMood === mood.id ? ' active' : ''}`;
    btn.textContent = `${mood.icon} ${mood.label}`;
    btn.title = mood.description;
    btn.addEventListener('click', () => {
      state.activeMood = mood.id;
      renderMoods();
      sendWs({ type: 'set_mood', profileId: state.activeProfileId, mood: mood.id });
      refreshRecommendations();
    });
    els.moodRail.appendChild(btn);
  }
}

function createPlatformLogoImg(platformInfo, className = 'platform-logo') {
  const img = document.createElement('img');
  img.className = className;
  img.src = platformInfo.logoUrl || `/logos/${platformInfo.id}.svg`;
  img.alt = '';
  img.width = 24;
  img.height = 16;
  return img;
}

function renderPlatformBadge(el, platformInfo) {
  el.replaceChildren(
    createPlatformLogoImg(platformInfo),
    document.createTextNode(platformInfo.badge)
  );
  el.style.setProperty('--platform-color', platformInfo.color);
}

function renderPlatforms() {
  els.platformRail.replaceChildren();
  const entries = [{ id: 'all', name: 'All OTTs' }, ...Object.values(state.platforms)];
  for (const plat of entries) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `chip-btn${state.platformFilter === plat.id ? ' active' : ''}`;
    if (plat.logoUrl) {
      btn.append(createPlatformLogoImg(plat, 'chip-logo'), document.createTextNode(plat.name));
    } else {
      btn.textContent = plat.name;
    }
    btn.addEventListener('click', () => {
      state.platformFilter = plat.id;
      renderPlatforms();
      refreshRecommendations();
    });
    els.platformRail.appendChild(btn);
  }
}

const ALL_OTTS_VIBE = '#52525b';

function applyVibeColor(overrideColor) {
  const color = overrideColor || (
    state.platformFilter !== 'all'
      ? state.platforms[state.platformFilter]?.color
      : ALL_OTTS_VIBE
  );
  if (color) {
    document.documentElement.style.setProperty('--hero-accent', color);
  }
}

function renderHeroAndRail() {
  const recs = state.recommendations;
  if (!recs.length) {
    applyVibeColor();
    els.heroTitle.textContent = 'No titles match this OTT filter';
    els.heroTagline.textContent = 'Try switching back to All OTTs or picking another mood.';
    els.heroSynopsis.textContent = '';
    els.recommendationRail.replaceChildren();
    return;
  }

  if (state.selectedIndex >= recs.length) state.selectedIndex = 0;
  const active = recs[state.selectedIndex];
  const { title, platformInfo, totalScore, breakdown, reasons } = active;

  applyVibeColor();

  renderPlatformBadge(els.heroPlatformBadge, platformInfo);
  els.heroMatchBadge.textContent = `${totalScore}% Match`;
  els.heroSpecs.textContent = `${title.type} • ${title.year} • ${title.durationMinutes}m • ★ ${title.rating}`;
  els.heroTitle.textContent = title.title;
  els.heroTagline.textContent = title.tagline;
  els.heroSynopsis.textContent = title.synopsis;
  els.heroWatermark.replaceChildren(
    createPlatformLogoImg(platformInfo, 'poster-watermark-logo'),
    document.createTextNode(` ${platformInfo.name}`)
  );
  els.heroPosterTitle.textContent = title.title;
  els.heroPosterImg.src = title.posterUrl || `/posters/${title.id}.svg`;
  els.heroPosterImg.alt = `Artwork for ${title.title}`;

  els.heroReasons.replaceChildren();
  for (const r of reasons) {
    const span = document.createElement('span');
    span.className = 'reason-chip';
    span.textContent = r;
    els.heroReasons.appendChild(span);
  }

  els.barBehavior.style.setProperty('--pct', `${breakdown.behavior}%`);
  els.barMood.style.setProperty('--pct', `${breakdown.mood}%`);
  els.barTime.style.setProperty('--pct', `${breakdown.timeOfDay}%`);
  els.valBehavior.textContent = `${breakdown.behavior}%`;
  els.valMood.textContent = `${breakdown.mood}%`;
  els.valTime.textContent = `${breakdown.timeOfDay}%`;

  els.recommendationRail.replaceChildren();
  recs.forEach((rec, index) => {
    const li = document.createElement('li');
    li.className = `rail-card${index === state.selectedIndex ? ' selected' : ''}`;
    li.tabIndex = 0;

    const top = document.createElement('div');
    top.className = 'rail-card-top';

    const platBadge = document.createElement('span');
    platBadge.className = 'platform-badge';
    renderPlatformBadge(platBadge, rec.platformInfo);

    const scoreBadge = document.createElement('span');
    scoreBadge.className = 'match-badge';
    scoreBadge.textContent = `${rec.totalScore}%`;

    top.append(platBadge, scoreBadge);

    const thumb = document.createElement('img');
    thumb.className = 'rail-card-thumb';
    thumb.src = rec.title.posterUrl || `/posters/${rec.title.id}.svg`;
    thumb.alt = `Artwork for ${rec.title.title}`;
    thumb.width = 320;
    thumb.height = 180;
    thumb.loading = 'lazy';

    const h3 = document.createElement('h3');
    h3.textContent = rec.title.title;

    const meta = document.createElement('p');
    meta.className = 'rail-card-meta';
    meta.textContent = `${rec.title.genres.slice(0, 2).join(' • ')} • ${rec.title.durationMinutes}m`;

    const reason = document.createElement('p');
    reason.className = 'rail-card-reason';
    reason.textContent = rec.reasons[0] || '';

    li.append(thumb, top, h3, meta, reason);
    li.addEventListener('click', () => {
      state.selectedIndex = index;
      renderHeroAndRail();
    });
    li.addEventListener('dblclick', () => {
      state.selectedIndex = index;
      openPlayerForTitle(rec.title.id);
    });

    els.recommendationRail.appendChild(li);
  });
}

function renderRoomSidebar() {
  if (!state.room) return;
  els.roomCodeBadge.textContent = state.room.code;
  els.sidebarRoomCode.textContent = state.room.code;
  els.companionLink.href = `/mobile.html?room=${encodeURIComponent(state.room.code)}`;

  els.participantsList.replaceChildren();
  for (const p of state.room.participants) {
    const li = document.createElement('li');
    li.className = 'participant-item';
    const moodMeta = state.moods.find((m) => m.id === p.mood);
    const left = document.createElement('span');
    left.textContent = `${p.avatar} ${p.name}`;
    const right = document.createElement('span');
    right.textContent = moodMeta ? `${moodMeta.icon} ${moodMeta.id}` : p.mood;
    li.append(left, right);
    els.participantsList.appendChild(li);
  }

  els.pollList.replaceChildren();
  const voteEntries = Object.entries(state.room.votes || {})
    .filter(([, voters]) => voters.length > 0)
    .sort((a, b) => b[1].length - a[1].length);

  if (voteEntries.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'poll-item';
    empty.textContent = 'No votes yet — vote on a title!';
    els.pollList.appendChild(empty);
  } else {
    for (const [titleId, voters] of voteEntries) {
      const titleObj = state.catalog.find((t) => t.id === titleId);
      const li = document.createElement('li');
      li.className = 'poll-item';
      const label = document.createElement('span');
      label.textContent = titleObj ? titleObj.title : titleId;
      const count = document.createElement('strong');
      count.textContent = `${voters.length} vote${voters.length === 1 ? '' : 's'}`;
      li.append(label, count);
      els.pollList.appendChild(li);
    }
  }

  renderChatList(state.room.chat);
}

function renderChatList(messages) {
  els.chatFeed.replaceChildren();
  for (const msg of messages) {
    const li = document.createElement('li');
    li.className = 'chat-item';
    const strong = document.createElement('strong');
    strong.textContent = `${msg.senderAvatar} ${msg.senderName}: `;
    li.append(strong, document.createTextNode(msg.text));
    els.chatFeed.appendChild(li);
  }
  els.chatFeed.scrollTop = els.chatFeed.scrollHeight;
}

function spawnFloatingReaction(emoji) {
  const el = document.createElement('span');
  el.className = 'floating-emoji';
  el.textContent = emoji;
  el.style.left = `${15 + Math.random() * 70}%`;
  els.floatingReactionsLayer.appendChild(el);
  setTimeout(() => el.remove(), 2200);
}

function pushOverlayChatToast(msg) {
  const div = document.createElement('div');
  div.className = 'overlay-toast';
  div.textContent = `${msg.senderAvatar} ${msg.senderName}: ${msg.text}`;
  els.playerChatOverlay.appendChild(div);
  while (els.playerChatOverlay.children.length > 3) {
    els.playerChatOverlay.firstChild.remove();
  }
  setTimeout(() => div.remove(), 5000);
}

function syncPlayerView() {
  if (!state.room) return;
  const playback = state.room.playback;
  const titleObj = state.catalog.find((t) => t.id === playback.titleId) || state.catalog[0];
  const plat = state.platforms[titleObj.platform];

  els.playerDialogTitle.textContent = titleObj.title;
  renderPlatformBadge(els.playerOttBadge, plat);
  els.playerDeeplink.textContent = titleObj.deepLink;
  els.playerStageImg.src = titleObj.posterUrl || `/posters/${titleObj.id}.svg`;
  els.playerStageImg.alt = `Scene backdrop for ${titleObj.title}`;
  applyVibeColor(plat.color);

  const t = playback.currentTime;
  const scenes = titleObj.scenes || [];
  let activeScene = scenes[0] || { label: titleObj.title, caption: titleObj.tagline };
  for (const scene of scenes) {
    if (t >= scene.time) activeScene = scene;
  }

  els.playerSceneLabel.textContent = activeScene.label;
  els.playerSceneCaption.textContent = activeScene.caption;
  els.playerScrubber.value = Math.min(90, Math.floor(t));
  els.playerStatePill.textContent = `${playback.playing ? 'PLAYING' : 'PAUSED'} • ${formatTime(t)}`;
  els.playerPlayToggle.textContent = playback.playing ? '⏸ Pause Synced' : '▶ Play Synced';
}

function openPlayerForTitle(titleId) {
  sendWs({ type: 'playback_control', action: 'load', titleId });
  if (!els.playerDialog.open) {
    els.playerDialog.showModal();
  }
  syncPlayerView();
}

async function refreshRecommendations() {
  if (state.mode === 'group' && state.room && state.platformFilter === 'all' && !state.promptText) {
    state.recommendations = state.room.groupRecommendations || [];
    els.railHeading.textContent = `AI Watch-Party Consensus (${state.room.participants.length} viewers)`;
    els.modeToggleLabel.textContent = 'Mode: Group Watch Party';
    renderHeroAndRail();
    return;
  }

  if (state.mode === 'group' && state.room) {
    // Filter or re-query group consensus
    const base = state.room.groupRecommendations || [];
    const filtered = state.platformFilter === 'all'
      ? base
      : base.filter((r) => r.title.platform === state.platformFilter);
    state.recommendations = filtered;
    els.railHeading.textContent = `AI Watch-Party Consensus (${state.room.participants.length} viewers)`;
    els.modeToggleLabel.textContent = 'Mode: Group Watch Party';
    renderHeroAndRail();
    return;
  }

  const params = new URLSearchParams({
    profileId: state.activeProfileId,
    mood: state.activeMood,
    timeOfDay: state.timeOfDay,
    prompt: state.promptText,
    platform: state.platformFilter
  });

  const res = await fetch(`/api/recommendations?${params.toString()}`);
  const data = await res.json();
  state.recommendations = data.recommendations || [];
  els.railHeading.textContent = `Personalized for ${currentProfile().name}`;
  els.modeToggleLabel.textContent = 'Mode: Solo Personalized';
  renderHeroAndRail();
}

async function sendBehaviorFeedback(action) {
  const active = state.recommendations[state.selectedIndex];
  if (!active) return;

  await fetch('/api/feedback', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      profileId: state.activeProfileId,
      titleId: active.title.id,
      action
    })
  });

  if (action === 'skip') {
    els.aiSummaryText.textContent = `Noted! Deprioritizing titles similar to "${active.title.title}" for ${currentProfile().name}.`;
  } else {
    els.aiSummaryText.textContent = `Boosted ${active.title.genres.join(' / ')} affinity for ${currentProfile().name}.`;
  }

  if (state.mode === 'group') {
    sendWs({ type: 'room_context', timeOfDay: state.timeOfDay, promptText: state.promptText });
  } else {
    await refreshRecommendations();
  }
}

function connectWebSocket(roomCode) {
  if (state.ws) {
    state.ws.close();
  }
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const ws = new WebSocket(`${proto}//${location.host}/ws?room=${encodeURIComponent(roomCode)}`);
  state.ws = ws;

  ws.addEventListener('open', () => {
    els.wsStatus.textContent = 'Live Sync';
    els.wsStatus.classList.add('online');
    ws.send(JSON.stringify({
      type: 'join_room',
      roomCode,
      profileId: state.activeProfileId,
      mood: state.activeMood
    }));
  });

  ws.addEventListener('close', () => {
    els.wsStatus.textContent = 'Offline';
    els.wsStatus.classList.remove('online');
  });

  ws.addEventListener('message', (event) => {
    const msg = JSON.parse(event.data);
    if (msg.type === 'room_state') {
      state.room = msg.room;
      renderRoomSidebar();
      if (state.mode === 'group') {
        refreshRecommendations();
      }
      if (els.playerDialog.open) {
        syncPlayerView();
      }
    } else if (msg.type === 'reaction') {
      spawnFloatingReaction(msg.emoji);
    } else if (msg.type === 'chat_message') {
      if (state.room) {
        state.room.chat.push(msg.message);
        renderChatList(state.room.chat);
      }
      if (els.playerDialog.open) {
        pushOverlayChatToast(msg.message);
      }
    } else if (msg.type === 'remote_nav') {
      handleRemoteDirection(msg.direction);
    }
  });
}

function handleRemoteDirection(direction) {
  if (direction === 'right') {
    state.selectedIndex = Math.min(state.recommendations.length - 1, state.selectedIndex + 1);
    renderHeroAndRail();
  } else if (direction === 'left') {
    state.selectedIndex = Math.max(0, state.selectedIndex - 1);
    renderHeroAndRail();
  } else if (direction === 'select') {
    const active = state.recommendations[state.selectedIndex];
    if (active) openPlayerForTitle(active.title.id);
  } else if (direction === 'back' && els.playerDialog.open) {
    els.playerDialog.close();
  }
}

function wireEvents() {
  els.profileSelect.addEventListener('change', () => {
    state.activeProfileId = els.profileSelect.value;
    sendWs({ type: 'join_room', profileId: state.activeProfileId, mood: state.activeMood });
    refreshRecommendations();
  });

  els.timeSelect.addEventListener('change', () => {
    state.timeOfDay = els.timeSelect.value;
    sendWs({ type: 'room_context', timeOfDay: state.timeOfDay, promptText: state.promptText });
    refreshRecommendations();
  });

  els.modeToggleBtn.addEventListener('click', () => {
    state.mode = state.mode === 'group' ? 'solo' : 'group';
    refreshRecommendations();
  });

  els.aiPromptForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    state.promptText = els.aiPromptInput.value.trim();
    els.aiSummaryText.textContent = 'Thinking across your OTT catalogs...';

    if (state.mode === 'group') {
      sendWs({ type: 'room_context', timeOfDay: state.timeOfDay, promptText: state.promptText });
    }

    const res = await fetch('/api/ai-concierge', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        profileId: state.activeProfileId,
        mood: state.activeMood,
        timeOfDay: state.timeOfDay,
        promptText: state.promptText,
        roomCode: state.mode === 'group' ? state.roomCode : null
      })
    });
    const data = await res.json();
    if (data.insight) {
      els.aiSourceBadge.textContent = data.insight.source === 'gemini-ai' ? 'Gemini AI' : 'Campfire AI';
      els.aiSummaryText.textContent = data.insight.summary;
      if (data.insight.mood) {
        state.activeMood = data.insight.mood;
        renderMoods();
      }
    }
    if (data.recommendations) {
      state.recommendations = data.recommendations;
      state.selectedIndex = 0;
      renderHeroAndRail();
    }
  });

  els.heroWatchBtn.addEventListener('click', () => {
    const active = state.recommendations[state.selectedIndex];
    if (active) openPlayerForTitle(active.title.id);
  });

  els.heroVoteBtn.addEventListener('click', () => {
    const active = state.recommendations[state.selectedIndex];
    if (active) {
      sendWs({ type: 'vote_title', titleId: active.title.id, profileId: state.activeProfileId });
    }
  });

  els.heroLikeBtn.addEventListener('click', () => sendBehaviorFeedback('like'));
  els.heroSkipBtn.addEventListener('click', () => sendBehaviorFeedback('skip'));

  els.newRoomBtn.addEventListener('click', async () => {
    const res = await fetch('/api/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hostProfileId: state.activeProfileId, hostMood: state.activeMood, timeOfDay: state.timeOfDay })
    });
    const data = await res.json();
    if (data.room) {
      state.roomCode = data.room.code;
      connectWebSocket(state.roomCode);
    }
  });

  els.tvChatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = els.tvChatInput.value.trim();
    if (!text) return;
    const p = currentProfile();
    sendWs({ type: 'send_chat', text, senderName: p.name, senderAvatar: p.avatar });
    els.tvChatInput.value = '';
  });

  document.querySelectorAll('.react-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = currentProfile();
      sendWs({ type: 'send_reaction', emoji: btn.dataset.emoji, senderName: p.name, senderAvatar: p.avatar });
    });
  });

  els.playerPlayToggle.addEventListener('click', () => {
    const isPlaying = state.room?.playback?.playing;
    sendWs({
      type: 'playback_control',
      action: isPlaying ? 'pause' : 'play',
      time: Number(els.playerScrubber.value)
    });
  });

  els.playerBackBtn.addEventListener('click', () => {
    const next = Math.max(0, Number(els.playerScrubber.value) - 15);
    sendWs({ type: 'playback_control', action: 'seek', time: next });
  });

  els.playerFwdBtn.addEventListener('click', () => {
    const next = Math.min(90, Number(els.playerScrubber.value) + 15);
    sendWs({ type: 'playback_control', action: 'seek', time: next });
  });

  els.playerScrubber.addEventListener('change', () => {
    sendWs({ type: 'playback_control', action: 'seek', time: Number(els.playerScrubber.value) });
  });

  els.playerDialog.addEventListener('close', () => {
    els.playerDialog.returnValue = '';
    applyVibeColor();
  });

  // D-pad remote keyboard navigation
  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleRemoteDirection('right');
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handleRemoteDirection('left');
    }
  });

  // Advance simulated playback clock locally when room playback is playing
  state.playbackTimer = setInterval(() => {
    if (state.room?.playback?.playing && els.playerDialog.open) {
      state.room.playback.currentTime = (state.room.playback.currentTime + 1) % 90;
      syncPlayerView();
    }
  }, 1000);
}

async function init() {
  const res = await fetch('/api/bootstrap');
  const data = await res.json();
  state.profiles = data.profiles;
  state.moods = data.moods;
  state.platforms = data.platforms;
  state.catalog = data.catalog;
  state.timeOfDay = data.defaultTimeOfDay;
  state.roomCode = new URLSearchParams(location.search).get('room') || data.defaultRoomCode;

  els.timeSelect.value = state.timeOfDay;
  renderProfiles();
  renderMoods();
  renderPlatforms();
  wireEvents();
  connectWebSocket(state.roomCode);
}

init();
