# AENS Restaurant Agent Hub

Multi-agent agentic AI backend for targeting Indian restaurant owners on
WhatsApp + Telegram. Powered locally by **Hermes Agent (Nous Research)**
running in another terminal — Hermes owns the WhatsApp transport, this app
owns the agent pipeline, persistence, Telegram broadcast and the dashboard.

```
┌────────────────────┐        HTTP POST /hermes/message       ┌────────────────────────┐
│   Hermes Agent     │ ───────────────────────────────────►  │   FastAPI (this app)   │
│  (WhatsApp +       │                                        │                        │
│   Codex/LLM glue)  │ ◄───────────  reply text  ───────────  │  Orchestrator pipeline │
└────────────────────┘                                        │  ├─ Triage             │
                                                              │  ├─ Responder         │
            ┌─────────────────────────────────────────────────┤  ├─ Telegram Broadcast │
            │                                                 │  ├─ Escalation        │
            ▼                                                 │  └─ Memory (SQLite)   │
   ┌────────────────┐         ┌───────────────────┐           └─────────┬──────────────┘
   │  Telegram bot  │ ◄────── │  voice (gTTS+ogg) │                     │
   │  (polling)     │         └───────────────────┘                     ▼
   └────────────────┘                                            ┌───────────────┐
                                                                 │  Dashboard UI │
                                                                 │   (/ static)  │
                                                                 └───────────────┘
```

## Prerequisites
- Python **3.11+**
- **ffmpeg** in PATH (required for `pydub` → `.ogg`/opus voice notes)
  - Windows: `winget install Gyan.FFmpeg` or download from ffmpeg.org
  - macOS: `brew install ffmpeg`
  - Linux: `apt install ffmpeg`
- **Hermes Agent** already running locally (default `http://localhost:11434`)
- A Telegram bot token + group id (see below)

## Setup
```bash
cd aens-restaurant-hub
python -m venv .venv
.venv\Scripts\activate           # Windows
# or: source .venv/bin/activate  # macOS/Linux

pip install -r requirements.txt
copy .env.example .env           # or: cp .env.example .env
# edit .env — set TELEGRAM_BOT_TOKEN, TELEGRAM_GROUP_ID, OWNER_* entries

python main.py
```
The app serves the dashboard at <http://localhost:8000/>.

## How Hermes forwards messages
Hermes is already wired to WhatsApp (no ngrok / no webhook setup needed here).
Configure Hermes to POST every inbound WA message to:

```
POST http://localhost:8000/hermes/message
Content-Type: application/json

{ "phone": "919876543210", "message": "Hi, can you automate Zomato orders?", "channel": "whatsapp" }
```

The response body contains `{ "ok": true, "result": { ..., "reply": "..." } }` — Hermes
sends the `reply` back to WhatsApp.

## Telegram bot — get token + group id
1. Talk to [@BotFather](https://t.me/BotFather), `/newbot`, copy the token into
   `TELEGRAM_BOT_TOKEN`.
2. Add the bot to the ops group (give it admin so it can post voice notes).
3. Send any message in the group, then call `https://api.telegram.org/bot<TOKEN>/getUpdates`
   to find `chat.id` — paste it into `TELEGRAM_GROUP_ID` (it starts with `-100`).
4. For 🔥 hot-lead pings to a single operator, set `TELEGRAM_OPERATOR_ID` to
   their personal Telegram user id.

Restart `python main.py` — the polling bot starts in the same process.

## Registered owners (test mode)
Add hardcoded test numbers to `.env`:
```
OWNER_919876543210=Raja|Spice Garden|Coimbatore
OWNER_918765432109=Priya|Dosa Palace|Chennai
```
Loaded once at startup. Unregistered numbers receive the generic reply
*"Hi! This is AENS AI. We'll be with you shortly."* and the pipeline stops.

## Sample end-to-end flow
1. Owner Raja (`+91 98765 43210`) sends WhatsApp: *"Hi, we do 100 covers a night, can it automate Zomato orders?"*
2. Hermes intercepts, POSTs to `/hermes/message`.
3. Orchestrator → Triage classifies `hot_lead`, score 9, language `en`, extracts cuisine.
4. Responder generates a reply via Hermes (falls back to template if Hermes is down).
5. Reply text returned to Hermes → sent on WhatsApp.
6. Telegram Broadcast posts a lead card to the ops group **and** sends a `.ogg` voice
   summary ("New restaurant lead. Raja from Spice Garden in Coimbatore. Intent: hot lead…").
7. Escalation fires (score ≥ 8): operator gets a 🔥 priority alert in their DM.
8. Memory persists owner profile, message history and the full agent trace in SQLite.
9. The dashboard at `/` polls `/api/*` every 4s and updates in real time.

## API endpoints
| Method | Path                       | Purpose                              |
| ------ | -------------------------- | ------------------------------------ |
| POST   | `/hermes/message`          | Inbound from Hermes (WhatsApp)       |
| GET    | `/api/leads`               | All leads, newest first              |
| GET    | `/api/leads/{phone}`       | Single owner + history + traces      |
| GET    | `/api/traces`              | Agent trace log + tail-able lines    |
| GET    | `/api/stats`               | Dashboard counters                   |
| GET    | `/api/telegram/feed`       | Recent TG group posts                |
| GET    | `/api/trace/latest`        | Last full pipeline trace             |
| GET    | `/healthz`                 | Liveness probe                       |

## Files
- `main.py` — FastAPI entrypoint, lifespan, static mount
- `agents/` — Orchestrator, Triage, Responder, Telegram Broadcast, Escalation, Memory
- `tools/` — Hermes HTTP client, Telegram, voice (gTTS+ffmpeg), SQLite CRUD, FAQ, owner registry
- `routers/` — `/hermes/message` and `/api/*`
- `telegram/bot.py` — polling bot, runs as background task
- `db/` — SQLAlchemy async models (`RestaurantOwner`, `Message`, `AgentTrace`, `TelegramPost`)
- `data/restaurant_faq.json` — knowledge base for Responder
- `static/` — dashboard (React via Babel-in-browser, designed in Claude Design)

## Rules
- Full async (httpx, aiosqlite)
- Pydantic v2 schemas
- Every external call wrapped in try/except with logging
- Voice temp files auto-deleted after sending
- No mock data on the dashboard — everything is fetched from the live `/api/*` endpoints
