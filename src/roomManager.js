import { CATALOG } from './data/catalog.js';
import { getGroupConsensusRecommendations, resolveTimeOfDay } from './recommender.js';

export class RoomManager {
  constructor(profilesMap) {
    this.profilesMap = profilesMap;
    this.rooms = new Map();
  }

  generateCode() {
    const num = Math.floor(10 + Math.random() * 89);
    const code = `FIRE-${num}`;
    return this.rooms.has(code) ? this.generateCode() : code;
  }

  createRoom({ code, hostProfileId = 'anushka', hostMood = 'chill', timeOfDay } = {}) {
    const roomCode = (code || this.generateCode()).toUpperCase();
    if (this.rooms.has(roomCode)) {
      return this.rooms.get(roomCode);
    }

    const hostProfile = this.profilesMap.get(hostProfileId) || [...this.profilesMap.values()][0];
    const room = {
      code: roomCode,
      createdAt: Date.now(),
      timeOfDay: timeOfDay || resolveTimeOfDay(),
      promptText: '',
      participants: new Map([
        [
          hostProfile.id,
          {
            profileId: hostProfile.id,
            mood: hostMood,
            role: 'host',
            joinedAt: Date.now()
          }
        ]
      ]),
      playback: {
        titleId: CATALOG[0].id,
        playing: false,
        currentTime: 0,
        updatedAt: Date.now()
      },
      votes: new Map(), // titleId -> Set(profileId)
      chat: [
        {
          id: `msg-welcome-${roomCode}`,
          senderName: 'FirePulse AI',
          senderAvatar: '✨',
          text: `Watch party ${roomCode} ready. Invite friends via the Companion view to blend moods!`,
          timestamp: Date.now()
        }
      ]
    };

    this.rooms.set(roomCode, room);
    return room;
  }

  getRoom(code) {
    return this.rooms.get(String(code || '').toUpperCase()) || null;
  }

  joinParticipant(code, { profileId, mood = 'chill' }) {
    const room = this.getRoom(code);
    if (!room) return null;
    const profile = this.profilesMap.get(profileId);
    if (!profile) return null;

    const existing = room.participants.get(profileId);
    room.participants.set(profileId, {
      profileId,
      mood,
      role: existing?.role || 'guest',
      joinedAt: existing?.joinedAt || Date.now()
    });
    return room;
  }

  leaveParticipant(code, profileId) {
    const room = this.getRoom(code);
    if (!room) return null;
    if (room.participants.size > 1) {
      room.participants.delete(profileId);
    }
    return room;
  }

  updateMood(code, { profileId, mood }) {
    const room = this.getRoom(code);
    if (!room) return null;
    const member = room.participants.get(profileId);
    if (member) {
      member.mood = mood;
    } else if (this.profilesMap.has(profileId)) {
      this.joinParticipant(code, { profileId, mood });
    }
    return room;
  }

  updateRoomContext(code, { timeOfDay, promptText }) {
    const room = this.getRoom(code);
    if (!room) return null;
    if (timeOfDay) room.timeOfDay = timeOfDay;
    if (typeof promptText === 'string') room.promptText = promptText;
    return room;
  }

  updatePlayback(code, { action, titleId, time }) {
    const room = this.getRoom(code);
    if (!room) return null;

    if (action === 'load' && titleId && CATALOG.some((t) => t.id === titleId)) {
      room.playback.titleId = titleId;
      room.playback.currentTime = 0;
      room.playback.playing = true;
    } else if (action === 'play') {
      if (titleId && CATALOG.some((t) => t.id === titleId)) {
        room.playback.titleId = titleId;
      }
      if (typeof time === 'number') room.playback.currentTime = Math.max(0, time);
      room.playback.playing = true;
    } else if (action === 'pause') {
      if (typeof time === 'number') room.playback.currentTime = Math.max(0, time);
      room.playback.playing = false;
    } else if (action === 'seek' && typeof time === 'number') {
      room.playback.currentTime = Math.max(0, time);
    }
    room.playback.updatedAt = Date.now();
    return room;
  }

  addChatMessage(code, { senderName, senderAvatar, text }) {
    const room = this.getRoom(code);
    if (!room) return null;
    const trimmed = String(text || '').trim().slice(0, 240);
    if (!trimmed) return null;

    const msg = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      senderName: senderName || 'Viewer',
      senderAvatar: senderAvatar || '🍿',
      text: trimmed,
      timestamp: Date.now()
    };
    room.chat.push(msg);
    if (room.chat.length > 40) {
      room.chat.shift();
    }
    return msg;
  }

  toggleVote(code, { titleId, profileId }) {
    const room = this.getRoom(code);
    if (!room || !CATALOG.some((t) => t.id === titleId)) return null;

    if (!room.votes.has(titleId)) {
      room.votes.set(titleId, new Set());
    }
    const voters = room.votes.get(titleId);
    if (voters.has(profileId)) {
      voters.delete(profileId);
    } else {
      voters.add(profileId);
    }
    return room;
  }

  serializeRoom(code) {
    const room = this.getRoom(code);
    if (!room) return null;

    const participants = [...room.participants.values()]
      .map((member) => {
        const profile = this.profilesMap.get(member.profileId);
        return profile ? { ...member, profile } : null;
      })
      .filter(Boolean);

    const groupConsensus = getGroupConsensusRecommendations(participants, {
      timeOfDay: room.timeOfDay,
      promptText: room.promptText
    });

    const votes = {};
    for (const [titleId, voters] of room.votes.entries()) {
      votes[titleId] = [...voters];
    }

    return {
      code: room.code,
      timeOfDay: room.timeOfDay,
      promptText: room.promptText,
      participants: participants.map((p) => ({
        profileId: p.profileId,
        name: p.profile.name,
        avatar: p.profile.avatar,
        color: p.profile.color,
        mood: p.mood,
        role: p.role,
        subscriptions: p.profile.subscriptions
      })),
      playback: { ...room.playback },
      votes,
      chat: [...room.chat],
      groupRecommendations: groupConsensus.recommendations.slice(0, 8)
    };
  }
}
