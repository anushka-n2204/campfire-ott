<div align="center">

# 🔥 Campfire OTT

**AI-driven personalized cross-OTT content discovery & real-time social watch-party experience for Fire TV.**

[![CI](https://github.com/anushka-n2204/campfire-ott/actions/workflows/ci.yml/badge.svg)](https://github.com/anushka-n2204/campfire-ott/actions/workflows/ci.yml)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![WebSockets](https://img.shields.io/badge/Sync-WebSockets-0ea5e9)](https://github.com/websockets/ws)
[![Repo](https://img.shields.io/badge/GitHub-campfire--ott-f97316?logo=github)](https://github.com/anushka-n2204/campfire-ott)

*Gather around one screen—blending mood, past viewing behavior, time of day, and group consensus across Prime Video, Netflix, Hulu, and YouTube.*

</div>

---

## ✨ Why Campfire OTT?

Choosing what to watch on TV—especially with friends or family—breaks down in two places:
1. **Fragmented OTT Silos:** Recommendations are trapped inside individual streaming apps rather than unified around your current vibe.
2. **Clunky Living-Room Social UX:** Typing chat messages or coordinating "what should we all watch?" with a TV remote is frustrating.

**Campfire OTT** solves both by pairing a **10-foot Fire TV interface** with an **AI contextual recommendation engine** and a **Mobile Second-Screen Companion** connected over WebSockets.

---

## 📸 Preview

| Fire TV 10-Foot UI | Mobile Second-Screen Companion |
| :---: | :---: |
| ![Campfire OTT Fire TV UI](docs/tv_preview.png) | ![Campfire OTT Mobile Companion](docs/mobile_preview.png) |

---

## 🚀 Key Features

| Capability | What It Does | Implementation |
| :--- | :--- | :--- |
| **Mood + Behavior + Time AI** | Ranks titles across 4 OTT platforms using watch history (completions, rewatches, skips), active mood chips or natural-language prompts, and time-of-day context (`morning`, `afternoon`, `evening`, `late_night`). | [`src/recommender.js`](src/recommender.js) |
| **Fairness-Aware Group Blend** | Combines arithmetic + geometric means across all watch-party participants so one loud preference doesn't steamroll the group, while surfacing shared OTT subscription coverage. | [`getGroupConsensusRecommendations`](src/recommender.js) |
| **Optional Gemini AI Concierge** | Enhances natural-language mood queries with conversational reasoning via `.env` (`GEMINI_API_KEY`), with seamless fallback to the deterministic local engine. | [`src/aiEnhancer.js`](src/aiEnhancer.js) |
| **Synced Cross-OTT Watch Party** | Real-time WebSocket room state (`FIRE-42` pre-seeded) syncing `load`, `play`, `pause`, `seek`, floating emoji reactions, live chat toasts, and **Vote Next Up** polls. | [`src/roomManager.js`](src/roomManager.js) |
| **Mobile Second-Screen & Remote** | Friends join from their phones to set their live mood (instantly updating the TV's Group AI), chat without a TV keyboard, react live, and control the TV with D-pad buttons. | [`public/mobile.html`](public/mobile.html) |

---

## 🏗️ Architecture

```mermaid
flowchart LR
  TV["Fire TV 10-Foot UI<br/>(public/index.html)"] <-->|"WebSocket /ws + REST"| Server["Node.js Server<br/>(src/server.js)"]
  Phone["Mobile Companion UI<br/>(public/mobile.html)"] <-->|"WebSocket /ws"| Server
  Server --> Rooms["Watch Party Room Manager<br/>(src/roomManager.js)"]
  Server --> Rec["Contextual AI Recommender<br/>(src/recommender.js)"]
  Rooms --> Rec
  Rec --> Data["Cross-OTT Catalog & Profiles<br/>(src/data/)"]
  Server -.->|"Optional LLM Concierge"| Gemini["Gemini AI / Local Fallback<br/>(src/aiEnhancer.js)"]
```

---

## 🧠 How Recommendations Work

### 1. Solo Contextual Scoring
Each title is scored using a weighted composite across three primary signals plus subscription/prompt adjustments:
- **Past Behavior (`36%`)** — genre affinities learned from watch history, completion boosts, rewatch boosts, and skip penalties (updated live when you click **Like** or **Not in Mood**).
- **Mood Alignment (`36%`)** — matches selected mood chips (`chill`, `hyped`, `funny`, `curious`, `cozy`, `thrilled`, `melancholy`) and keywords extracted from natural-language prompts.
- **Time-of-Day Fit (`28%`)** — adapts pacing and runtime suitability (e.g., shorter, lighter picks for `morning` or `late_night`, flagship/binge picks for `evening`).

### 2. Group Watch-Party Consensus
When multiple viewers are in a room, Campfire OTT computes every member's individual match score and blends:
- `45%` **Arithmetic Mean** (overall group excitement)
- `55%` **Geometric Mean** (penalizes titles that any single viewer strongly dislikes)

---

## ⚡ Quick Start

### Prerequisites
- **Node.js 20+** (tested on Node v26.4.0)

### Installation & Run
```bash
git clone https://github.com/anushka-n2204/campfire-ott.git
cd campfire-ott
npm install
npm start
```

Open in your browser:
- **Fire TV Experience:** `http://localhost:3000`
- **Mobile Companion (Second Screen):** `http://localhost:3000/mobile.html?room=FIRE-42`

> **Tip for Live Demoing:** Open both URLs side-by-side in two browser windows! Change Maya's mood on the Mobile Companion (`public/mobile.html`), send `🔥` reactions or chat messages, vote on titles, or tap **Prev / Next / Launch** to watch the Fire TV screen update in real time. Use `←` / `→` arrow keys on the TV view for D-pad navigation.

### Optional AI Key Setup
Campfire OTT runs **100% locally with zero API keys**. To enable optional Gemini-powered natural-language summaries:
```bash
cp .env.example .env
# Add your GEMINI_API_KEY in .env
```

---

## 🔌 API & WebSocket Reference

### REST Endpoints
| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/bootstrap` | Returns profiles, mood definitions, OTT platforms, catalog, and default room code (`FIRE-42`) |
| `GET` | `/api/recommendations` | Solo recommendations filtered by `profileId`, `mood`, `timeOfDay`, `prompt`, `platform` |
| `POST` | `/api/feedback` | Records `like` / `skip` feedback and dynamically updates user behavioral affinities |
| `POST` | `/api/ai-concierge` | Returns AI concierge summary + ranked recommendations (Gemini if configured, local fallback otherwise) |
| `POST` | `/api/rooms` | Creates a new watch-party room |
| `GET` | `/api/rooms/:code` | Fetches room state and live Group AI consensus picks |
| `POST` | `/api/rooms/:code/join` | Joins a viewer profile + mood to an existing room |

### WebSocket Events (`/ws?room=FIRE-42`)
- `join_room` — Join a watch-party room with `profileId` and `mood`
- `set_mood` — Update a participant's live mood and broadcast recalculated Group AI picks
- `room_context` — Sync `timeOfDay` or natural-language `promptText` across the room
- `playback_control` — Sync `load`, `play`, `pause`, and `seek` across TV and companion screens
- `send_reaction` / `send_chat` — Broadcast live floating emojis and party chat overlays
- `vote_title` — Toggle a participant's vote in the **Next Up Poll**
- `remote_nav` — Send D-pad navigation commands (`left`, `right`, `select`, `back`) from Mobile to TV

---

## 📁 Project Structure

```text
campfire-ott/
├── public/
│   ├── index.html          # Fire TV 10-foot living-room interface
│   ├── tv.js               # TV state, D-pad navigation, WebSocket sync & player dialog
│   ├── mobile.html         # Companion second-screen & remote control UI
│   ├── mobile.js           # Companion WebSocket client
│   └── styles/
│       ├── tv.css
│       └── mobile.css
├── src/
│   ├── server.js           # HTTP API + WebSocket server
│   ├── recommender.js      # Contextual solo & group consensus recommendation engine
│   ├── roomManager.js      # Multi-user watch-party state & voting manager
│   ├── aiEnhancer.js       # Optional Gemini AI concierge with deterministic fallback
│   ├── env.js              # Lightweight .env loader
│   └── data/
│       ├── catalog.js      # Cross-OTT catalog metadata & scene markers
│       └── profiles.js     # Sample viewer profiles & watch histories
├── tests/
│   ├── recommender.test.js # Unit tests for scoring, mood parsing & group consensus
│   └── api.test.js         # Integration tests for REST APIs & WebSocket sync
├── .env.example
├── .gitignore
└── package.json
```

---

## 🧪 Testing

Run the automated unit and WebSocket integration suite with Node's built-in test runner:

```bash
npm test
```

Verified suite coverage (**7/7 passing**):
- Time-of-day slot resolution (`morning`, `afternoon`, `evening`, `late_night`)
- Natural-language mood & runtime cue parsing
- Mood + time-of-day personalization ranking shifts
- Real-time behavioral feedback affinity updates (`like` / `skip`)
- Multi-viewer fairness-aware group consensus scoring
- REST API endpoints & WebSocket multi-client sync (`reaction` + `playback_control`)
