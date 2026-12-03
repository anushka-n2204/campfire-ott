import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';

import { CATALOG, MOODS, OTT_PLATFORMS } from './data/catalog.js';
import { INITIAL_PROFILES } from './data/profiles.js';
import { enhanceWithAI } from './aiEnhancer.js';
import { getEnvPath, loadEnvFile } from './env.js';
import {
  applyBehaviorFeedback,
  getPersonalizedRecommendations,
  resolveTimeOfDay
} from './recommender.js';
import { RoomManager } from './roomManager.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.join(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

loadEnvFile(getEnvPath(ROOT_DIR));

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png'
};

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  if (chunks.length === 0) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return null;
  }
}

export function createFireTVApp() {
  const profilesMap = new Map(
    INITIAL_PROFILES.map((p) => [p.id, structuredClone(p)])
  );
  const roomManager = new RoomManager(profilesMap);

  // Pre-seed a demo watch party room so multi-device demos work out of the box
  const defaultRoom = roomManager.createRoom({
    code: 'FIRE-42',
    hostProfileId: 'anushka',
    hostMood: 'curious'
  });
  roomManager.joinParticipant(defaultRoom.code, { profileId: 'rohan', mood: 'hyped' });

  const roomSockets = new Map(); // roomCode -> Set<WebSocket>

  function broadcastToRoom(roomCode, message) {
    const code = String(roomCode || '').toUpperCase();
    const clients = roomSockets.get(code);
    if (!clients) return;
    const serialized = JSON.stringify(message);
    for (const ws of clients) {
      if (ws.readyState === ws.OPEN) {
        ws.send(serialized);
      }
    }
  }

  function broadcastRoomState(roomCode) {
    const state = roomManager.serializeRoom(roomCode);
    if (!state) return;
    broadcastToRoom(roomCode, { type: 'room_state', room: state });
  }

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname;

    // API Routes
    if (pathname === '/api/bootstrap' && req.method === 'GET') {
      return sendJson(res, 200, {
        profiles: [...profilesMap.values()],
        moods: MOODS,
        platforms: OTT_PLATFORMS,
        catalog: CATALOG,
        defaultTimeOfDay: resolveTimeOfDay(),
        defaultRoomCode: defaultRoom.code
      });
    }

    if (pathname === '/api/recommendations' && req.method === 'GET') {
      const profileId = url.searchParams.get('profileId') || 'anushka';
      const profile = profilesMap.get(profileId);
      if (!profile) {
        return sendJson(res, 404, { error: 'Profile not found' });
      }
      const mood = url.searchParams.get('mood') || 'chill';
      const timeOfDay = url.searchParams.get('timeOfDay') || resolveTimeOfDay();
      const promptText = url.searchParams.get('prompt') || '';
      const platformFilter = url.searchParams.get('platform') || 'all';

      const result = getPersonalizedRecommendations(profile, {
        mood,
        timeOfDay,
        promptText,
        platformFilter
      });
      return sendJson(res, 200, result);
    }

    if (pathname === '/api/feedback' && req.method === 'POST') {
      const body = await readJsonBody(req);
      if (!body || !body.profileId || !body.titleId || !body.action) {
        return sendJson(res, 400, { error: 'profileId, titleId, and action are required' });
      }
      const profile = profilesMap.get(body.profileId);
      if (!profile) {
        return sendJson(res, 404, { error: 'Profile not found' });
      }
      const updated = applyBehaviorFeedback(profile, body.titleId, body.action);
      if (!updated) {
        return sendJson(res, 404, { error: 'Title not found' });
      }
      return sendJson(res, 200, { profile: updated });
    }

    if (pathname === '/api/ai-concierge' && req.method === 'POST') {
      const body = await readJsonBody(req);
      if (body === null) {
        return sendJson(res, 400, { error: 'Invalid JSON body' });
      }
      const profileId = body.profileId || 'anushka';
      const profile = profilesMap.get(profileId) || [...profilesMap.values()][0];
      const timeOfDay = body.timeOfDay || resolveTimeOfDay();
      const promptText = String(body.promptText || '');
      const mood = body.mood || 'chill';

      let topCandidates;
      let participants = null;
      if (body.roomCode && roomManager.getRoom(body.roomCode)) {
        const roomState = roomManager.serializeRoom(body.roomCode);
        participants = roomState.participants;
        topCandidates = roomState.groupRecommendations;
      } else {
        const solo = getPersonalizedRecommendations(profile, { mood, timeOfDay, promptText });
        topCandidates = solo.recommendations;
      }

      const insight = await enhanceWithAI({
        promptText,
        timeOfDay,
        participants,
        topCandidates
      });
      return sendJson(res, 200, { insight, recommendations: topCandidates });
    }

    if (pathname === '/api/rooms' && req.method === 'POST') {
      const body = await readJsonBody(req);
      if (body === null) {
        return sendJson(res, 400, { error: 'Invalid JSON body' });
      }
      const room = roomManager.createRoom(body);
      return sendJson(res, 201, { room: roomManager.serializeRoom(room.code) });
    }

    const roomMatch = pathname.match(/^\/api\/rooms\/([A-Za-z0-9-]+)$/);
    if (roomMatch && req.method === 'GET') {
      const room = roomManager.serializeRoom(roomMatch[1]);
      if (!room) {
        return sendJson(res, 404, { error: 'Watch party room not found' });
      }
      return sendJson(res, 200, { room });
    }

    const joinMatch = pathname.match(/^\/api\/rooms\/([A-Za-z0-9-]+)\/join$/);
    if (joinMatch && req.method === 'POST') {
      const body = await readJsonBody(req);
      if (!body || !body.profileId) {
        return sendJson(res, 400, { error: 'profileId is required' });
      }
      const room = roomManager.joinParticipant(joinMatch[1], body);
      if (!room) {
        return sendJson(res, 404, { error: 'Room or profile not found' });
      }
      broadcastRoomState(room.code);
      return sendJson(res, 200, { room: roomManager.serializeRoom(room.code) });
    }

    // Static file serving
    const safeRelPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const resolvedPath = path.resolve(PUBLIC_DIR, safeRelPath);
    if (!resolvedPath.startsWith(PUBLIC_DIR + path.sep) && resolvedPath !== PUBLIC_DIR) {
      res.writeHead(403);
      return res.end('Forbidden');
    }

    fs.readFile(resolvedPath, (err, content) => {
      if (err) {
        res.writeHead(404);
        return res.end('Not found');
      }
      const ext = path.extname(resolvedPath);
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      res.end(content);
    });
  });

  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws, req) => {
    const reqUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    let currentRoomCode = (reqUrl.searchParams.get('room') || defaultRoom.code).toUpperCase();

    function attachToRoom(roomCode) {
      if (!roomSockets.has(roomCode)) {
        roomSockets.set(roomCode, new Set());
      }
      roomSockets.get(roomCode).add(ws);
    }

    if (!roomManager.getRoom(currentRoomCode)) {
      roomManager.createRoom({ code: currentRoomCode });
    }
    attachToRoom(currentRoomCode);

    const initialState = roomManager.serializeRoom(currentRoomCode);
    if (initialState) {
      ws.send(JSON.stringify({ type: 'room_state', room: initialState }));
    }

    ws.on('message', (raw) => {
      let msg;
      try {
        msg = JSON.parse(raw.toString('utf8'));
      } catch {
        return;
      }

      const targetCode = (msg.roomCode || currentRoomCode).toUpperCase();

      switch (msg.type) {
        case 'join_room': {
          if (targetCode !== currentRoomCode) {
            roomSockets.get(currentRoomCode)?.delete(ws);
            currentRoomCode = targetCode;
            if (!roomManager.getRoom(currentRoomCode)) {
              roomManager.createRoom({ code: currentRoomCode, hostProfileId: msg.profileId });
            }
            attachToRoom(currentRoomCode);
          }
          if (msg.profileId) {
            roomManager.joinParticipant(currentRoomCode, {
              profileId: msg.profileId,
              mood: msg.mood || 'chill'
            });
          }
          broadcastRoomState(currentRoomCode);
          break;
        }
        case 'set_mood': {
          roomManager.updateMood(currentRoomCode, {
            profileId: msg.profileId,
            mood: msg.mood
          });
          broadcastRoomState(currentRoomCode);
          break;
        }
        case 'room_context': {
          roomManager.updateRoomContext(currentRoomCode, {
            timeOfDay: msg.timeOfDay,
            promptText: msg.promptText
          });
          broadcastRoomState(currentRoomCode);
          break;
        }
        case 'playback_control': {
          roomManager.updatePlayback(currentRoomCode, msg);
          broadcastRoomState(currentRoomCode);
          break;
        }
        case 'send_reaction': {
          if (msg.emoji) {
            broadcastToRoom(currentRoomCode, {
              type: 'reaction',
              emoji: String(msg.emoji).slice(0, 8),
              senderName: msg.senderName || 'Friend',
              senderAvatar: msg.senderAvatar || '🍿',
              timestamp: Date.now()
            });
          }
          break;
        }
        case 'send_chat': {
          const chatMsg = roomManager.addChatMessage(currentRoomCode, msg);
          if (chatMsg) {
            broadcastToRoom(currentRoomCode, { type: 'chat_message', message: chatMsg });
          }
          break;
        }
        case 'vote_title': {
          roomManager.toggleVote(currentRoomCode, {
            titleId: msg.titleId,
            profileId: msg.profileId
          });
          broadcastRoomState(currentRoomCode);
          break;
        }
        case 'remote_nav': {
          broadcastToRoom(currentRoomCode, {
            type: 'remote_nav',
            direction: msg.direction,
            senderName: msg.senderName || 'Companion'
          });
          break;
        }
      }
    });

    ws.on('close', () => {
      roomSockets.get(currentRoomCode)?.delete(ws);
    });
  });

  return { server, wss, roomManager, profilesMap };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const port = Number(process.env.PORT || 3000);
  const { server } = createFireTVApp();
  server.listen(port, () => {
    console.log(`FirePulse TV server running at http://localhost:${port}`);
    console.log(`Mobile Companion UI available at http://localhost:${port}/mobile.html?room=FIRE-42`);
  });
}
