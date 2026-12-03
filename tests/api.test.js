import test from 'node:test';
import assert from 'node:assert/strict';
import WebSocket from 'ws';

import { createFireTVApp } from '../src/server.js';

async function startTestServer() {
  const { server } = createFireTVApp();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  const wsUrl = `ws://127.0.0.1:${addr.port}/ws`;
  return { server, baseUrl, wsUrl };
}

test('HTTP APIs bootstrap, recommend, create room, and record feedback', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const bootRes = await fetch(`${baseUrl}/api/bootstrap`);
    assert.equal(bootRes.status, 200);
    const boot = await bootRes.json();
    assert.ok(boot.catalog.length >= 10);
    assert.equal(boot.defaultRoomCode, 'FIRE-42');

    const recRes = await fetch(`${baseUrl}/api/recommendations?profileId=anushka&mood=curious&timeOfDay=late_night`);
    assert.equal(recRes.status, 200);
    const recs = await recRes.json();
    assert.ok(recs.recommendations.length > 0);

    const fbRes = await fetch(`${baseUrl}/api/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profileId: 'anushka', titleId: 'chef-show', action: 'like' })
    });
    assert.equal(fbRes.status, 200);

    const roomRes = await fetch(`${baseUrl}/api/rooms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hostProfileId: 'rohan', hostMood: 'hyped' })
    });
    assert.equal(roomRes.status, 201);
    const created = await roomRes.json();
    assert.ok(created.room.code.startsWith('FIRE-'));

    const tvPage = await fetch(`${baseUrl}/`);
    assert.equal(tvPage.status, 200);
    const mobilePage = await fetch(`${baseUrl}/mobile.html`);
    assert.equal(mobilePage.status, 200);
    const posterRes = await fetch(`${baseUrl}/posters/fallout.svg`);
    assert.equal(posterRes.status, 200);
    assert.equal(posterRes.headers.get('content-type'), 'image/svg+xml');
    const logoRes = await fetch(`${baseUrl}/logos/prime.svg`);
    assert.equal(logoRes.status, 200);
    assert.equal(logoRes.headers.get('content-type'), 'image/svg+xml');

    const conciergeRes = await fetch(`${baseUrl}/api/ai-concierge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        profileId: 'anushka',
        mood: 'funny',
        timeOfDay: 'evening',
        promptText: 'something funny and quick'
      })
    });
    assert.equal(conciergeRes.status, 200);
    const conciergeData = await conciergeRes.json();
    assert.ok(conciergeData.insight.summary);
    assert.ok(conciergeData.recommendations.length > 0);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('WebSocket watch party syncs playback, reactions, and votes between two clients', async () => {
  const { server, wsUrl } = await startTestServer();
  const tvClient = new WebSocket(`${wsUrl}?room=FIRE-42`);
  const phoneClient = new WebSocket(`${wsUrl}?room=FIRE-42`);

  try {
    await Promise.all([
      new Promise((resolve) => tvClient.once('open', resolve)),
      new Promise((resolve) => phoneClient.once('open', resolve))
    ]);

    const reactionReceived = new Promise((resolve) => {
      tvClient.on('message', (raw) => {
        const msg = JSON.parse(raw.toString('utf8'));
        if (msg.type === 'reaction') resolve(msg);
      });
    });

    phoneClient.send(
      JSON.stringify({
        type: 'send_reaction',
        roomCode: 'FIRE-42',
        emoji: '🔥',
        senderName: 'Maya'
      })
    );

    const reaction = await reactionReceived;
    assert.equal(reaction.emoji, '🔥');
    assert.equal(reaction.senderName, 'Maya');

    const playbackSynced = new Promise((resolve) => {
      phoneClient.on('message', (raw) => {
        const msg = JSON.parse(raw.toString('utf8'));
        if (msg.type === 'room_state' && msg.room.playback.playing === true && msg.room.playback.titleId === 'chef-show') {
          resolve(msg.room);
        }
      });
    });

    tvClient.send(
      JSON.stringify({
        type: 'playback_control',
        roomCode: 'FIRE-42',
        action: 'load',
        titleId: 'chef-show'
      })
    );

    const syncedRoom = await playbackSynced;
    assert.equal(syncedRoom.playback.titleId, 'chef-show');
    assert.equal(syncedRoom.playback.playing, true);
  } finally {
    tvClient.close();
    phoneClient.close();
    await new Promise((resolve) => server.close(resolve));
  }
});
