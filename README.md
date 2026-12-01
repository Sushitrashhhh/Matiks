<div align="center">

# ⚡ MATIKS
### Think Fast. Win Louder. Play It Smart.

**A real-time competitive math dueling platform built for rapid calculations, rated 1v1 arenas, and brain sprints.**

[![Turborepo](https://img.shields.io/badge/Monorepo-Turborepo-000000?style=for-the-badge&logo=turborepo)](https://turbo.build/)
[![Next.js](https://img.shields.io/badge/Next.js%2016-000000?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![Bun](https://img.shields.io/badge/Runtime-Bun-fbf0df?style=for-the-badge&logo=bun&logoColor=black)](https://bun.sh/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Prisma](https://img.shields.io/badge/ORM-Prisma%207-2D3748?style=for-the-badge&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![WebSockets](https://img.shields.io/badge/Real--Time-WebSockets-010101?style=for-the-badge&logo=socket.io)](https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API)

</div>

---

## 📖 Overview

**Matiks** turns mental math into a high-octane esports duel. Players queue into live 1v1 arenas to solve rapid-fire arithmetic puzzles (addition, subtraction, multiplication, and clean division) against real opponents. With low-latency WebSockets, every correct answer synchronizes immediately across screens, pushing duelists into an adrenaline-fueled battle of speed and accuracy.

---

## ✨ Features

- **⚡ Real-Time 1v1 Duels**: Instant matchmaking or direct player challenge with live opponent score progress.
- **🟢 Active Arena Presence**: Live presence indicator showing connected duelists ready to battle in real time.
- **🔢 Tactile Dynamic Keypad**: Custom high-speed on-screen keypad and physical keyboard support designed for rapid input.
- **🏆 Ranked Elo Rating**: Every finished duel updates both players' Elo (K=32, starting at 1200), persisted transactionally.
- **🏅 Live Leaderboard & Stats**: Global top-10, win rate, rank and recent duel history pulled from real match data.
- **🛡️ Server-Authoritative & Cheat-Resistant**: Answers never reach the client; the server validates every submission, timer and result.
- **🔄 Resilient Connections**: Auto-reconnect with backoff and a 10 s grace window to resume a duel after a refresh.
- **🎨 Cyberpunk Neon Aesthetics**: Sleek dark UI with vibrant green laser lines, fluid glowing accents, and reactive feedback animations.

---

## 🗄️ Database Architecture & Schema

The database is built on **PostgreSQL** managed with **Prisma 7 ORM**, designed for fast relational lookups, game state tracking, and live match histories.

### Schema Diagram

![Matiks Database Schema](docs/database-schema.png)

### Entity-Relationship (ER) Model

```mermaid
erDiagram
    User ||--o| UserRating : has
    User ||--o{ GameMember : joins
    User ||--o{ QuestionAnswer : submits
    User ||--o{ Friends : sends
    User ||--o{ Friends : receives
    
    Game ||--|{ GameMember : includes
    Game ||--|{ Question : contains
    Game ||--o{ QuestionAnswer : records

    Question ||--o{ QuestionAnswer : validates

    User {
        String id PK
        String email UK
        String username UK
        String password
        DateTime createdAt
    }

    UserRating {
        String id PK
        String userId FK
        Int rating
    }

    Game {
        String id PK
        Int timelimit
        GameStatus status
        DateTime startedAt
        DateTime endedAt
    }

    GameMember {
        String id PK
        String gameId FK
        String userId FK
        GameMemberStatus status
    }

    Question {
        String id PK
        String gameId FK
        Int operation1
        Int operation2
        QuestionSign sign
        Int systemAnswer
    }

    QuestionAnswer {
        String id PK
        String questionId FK
        String gameId FK
        String userId FK
        Int answer
        DateTime createdAt
    }

    Friends {
        String id PK
        String senderId FK
        String receiverId FK
        FriendStatus status
        DateTime createdAt
    }
```

---

## 🏗️ Monorepo Architecture

Matiks is organized as a unified monorepo powered by **Turborepo** and **Bun**:

```
matiks/
├── apps/
│   ├── frontend/        # Next.js 16 (React 19, Tailwind CSS, App Router)
│   ├── http-backend/    # Express REST API (Auth, Profiles, Ratings)
│   └── ws-backend/      # Bun WebSocket Server (Matchmaking, Duels, Real-Time Sync)
├── packages/
│   ├── db/              # Prisma 7 client & PostgreSQL schema
│   ├── common/          # Shared Zod schemas, WS protocol types & game constants
│   ├── eslint-config/   # Shared ESLint configuration
│   └── typescript-config/ # Shared tsconfig bases
└── docs/                # Architecture diagrams & assets
```

---

## 🔌 WebSocket Protocol

The real-time duel engine in `apps/ws-backend` communicates over WebSockets via JSON messages:

All messages are validated server-side with Zod (`packages/common`). Answers never leave the server.

| Direction | Event Type | Description |
|---|---|---|
| **Client → Server** | `PLAY_GAME` | Quick match, or direct challenge with `{ targetUserId }` |
| **Client → Server** | `ACCEPT_GAME` | Accept a specific incoming challenge by `gameId` |
| **Client → Server** | `CANCEL_SEARCH` | Leave the queue / withdraw a challenge |
| **Client → Server** | `SUBMIT_ANSWER` | Answer the *current* question (wrong answers incur a 500 ms cooldown) |
| **Client → Server** | `LEAVE_GAME` | Forfeit the running duel |
| **Server → Client** | `ONLINE_USERS` | Active players and whether they're in a duel |
| **Server → Client** | `GAME_REQUEST` / `GAME_REQUEST_CANCELLED` | Incoming challenge (with challenger name) / withdrawn |
| **Server → Client** | `SEARCHING` / `SEARCH_CANCELLED` | Queue state for the requester |
| **Server → Client** | `GAME_START` | Opponent, question count and server deadline (`endsAt`) |
| **Server → Client** | `QUESTION` | Next question (operands + sign, no answer) |
| **Server → Client** | `ANSWER_RESULT` | Server verdict on the last submission |
| **Server → Client** | `OPPONENT_PROGRESS` | Live opponent score |
| **Server → Client** | `GAME_OVER` | Result (`WIN`/`LOSS`/`DRAW`), reason (`COMPLETED`/`TIMEOUT`/`FORFEIT`), new Elo |

Games end when a player solves every question, when the 60 s clock runs out (most solved wins), or on forfeit. A player who disconnects mid-game has 10 s to reconnect and resume before it counts as a forfeit. Finished games, answers and Elo updates are persisted in a single transaction.

---

## 🌐 HTTP API

Base URL: `http://localhost:4000/api/v1`. All responses use the shape `{ message, data }`.

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/auth/register` | — | Create an account `{ email, password }` (min 6 chars). Returns `{ token, user }` |
| `POST` | `/auth/login` | — | Log in `{ email, password }`. Returns `{ token, user }` |
| `GET` | `/auth/me` | Bearer | Profile with `rating`, `stats` (games, wins, losses, draws, rank) and `recentGames` |
| `GET` | `/leaderboard?limit=10` | — | Top players by rating (max 50) |
| `GET` | `/health` *(root)* | — | Liveness check |

Auth endpoints are rate-limited (20 requests / 15 min per IP) and return the same error for unknown emails and wrong passwords.

---

## 🛡️ Security & Fair Play

- **No answers on the wire** — clients only receive operands and the sign; the server checks every answer.
- **Current-question only** — replayed or out-of-order answers are ignored; wrong answers trigger a 500 ms cooldown to stop brute-forcing.
- **Validated input** — every WebSocket message and request body is parsed with Zod; malformed frames can't crash the server. WS frames are capped at 4 KB, JSON bodies at 10 KB.
- **Required secrets** — both servers refuse to start without `JWT_SECRET`; set `CORS_ORIGIN` to restrict browser origins in production.
- **One socket per user** — a new tab replaces the old connection; dead connections are reaped by a 30 s heartbeat.

---

## 🚀 Getting Started

### Prerequisites

- [Bun](https://bun.sh/) (v1.4+)
- [Docker Desktop](https://www.docker.com/) (for PostgreSQL)
- [Node.js](https://nodejs.org/) (v20+ recommended)

---

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/Sushitrashhhh/Matiks.git
cd Matiks
bun install
```

---

### 2. Start PostgreSQL with Docker

Run PostgreSQL 16 on port `5433`:

```bash
docker run -d --name matiks-postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=matiks \
  -p 5433:5432 \
  postgres:16-alpine
```

---

### 3. Configure Environment Variables

Copy each `.env.example` to `.env` and fill in the values:

```bash
cp packages/db/.env.example packages/db/.env
cp apps/http-backend/.env.example apps/http-backend/.env
cp apps/ws-backend/.env.example apps/ws-backend/.env
cp apps/frontend/.env.example apps/frontend/.env.local
```

`JWT_SECRET` is **required** and must be identical for both backends — the servers refuse to start without it. Generate one with `openssl rand -hex 32`. Point `DATABASE_URL` at your Postgres (e.g. port `5433` if you used the Docker command above).

---

### 4. Push Database Schema & Generate Prisma Client

```bash
bun run db:push
bun run db:generate
```

---

### 5. Run the Applications

You can run all services concurrently with Turborepo:

```bash
bun dev
```

Or run each service individually in dedicated terminals:

```bash
# Terminal 1: HTTP API Backend (Port 4000)
cd apps/http-backend
bun dev

# Terminal 2: WebSocket Duel Server (Port 8080)
cd apps/ws-backend
bun dev

# Terminal 3: Next.js Frontend (Port 3000)
cd apps/frontend
bun dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

### 6. Checks & Tests

```bash
bun run check-types   # TypeScript across all workspaces
bun run test          # Game-engine unit tests (bun test)
```

---

### 7. Inspecting the Database (Prisma Studio)

To explore and manage users, games, and ratings visually:

```bash
cd packages/db
bunx prisma studio
```

Open [http://localhost:5555](http://localhost:5555) in your browser.

---

## 👥 Dueling with Multiple Accounts Locally

1. Open `http://localhost:3000/auth?mode=register` in normal browser window (e.g. Account A: `player1`).
2. Open `http://localhost:3000/auth?mode=register` in an Incognito window (e.g. Account B: `player2`).
3. Both accounts will see the **LIVE** indicator and see each other under **ACTIVE DUELISTS**.
4. Click **`TAP TO CHALLENGE`** or **`PLAY QUICK MATCH ⚡`** to initiate a 1v1 sprint!

---

## 🛠️ Tech Stack

- **Frontend**: Next.js 16, React 19, TypeScript, Tailwind CSS 4
- **Backend API**: Node.js, Express, TypeScript, JWT, bcryptjs
- **Real-Time Engine**: Bun, WebSockets (`ws`)
- **Database**: PostgreSQL 16, Prisma 7 ORM
- **Monorepo Tools**: Turborepo, Bun Workspaces

---

## 📄 License

MIT License © 2026 [Sushitrashhhh](https://github.com/Sushitrashhhh)
