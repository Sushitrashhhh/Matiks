<div align="center">

# ⚡ MATIKS
### Think Fast. Win Louder. Play It Smart.

**A real-time competitive math dueling platform built for rapid calculations, rated 1v1 arenas, and brain sprints.**

[![Turborepo](https://img.shields.io/badge/Monorepo-Turborepo-000000?style=for-the-badge&logo=turborepo)](https://turbo.build/)
[![Next.js](https://img.shields.io/badge/Next.js%2015-000000?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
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
- **🏆 Ranked ELO & Progression**: Performance rating system that evolves with wins, losses, streaks, and solve times.
- **🧩 Daily Challenges & Puzzles**: Math Maze and Cross-Math sprints for solo XP and daily rewards.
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
│   ├── frontend/        # Next.js 15 (React 19, Tailwind CSS, App Router)
│   ├── http-backend/    # Express REST API (Auth, Profiles, Ratings)
│   └── ws-backend/      # Bun WebSocket Server (Matchmaking, Duels, Real-Time Sync)
├── packages/
│   ├── db/              # Prisma 7 client & PostgreSQL schema
│   ├── common/          # Shared Zod validation schemas & common utilities
│   ├── eslint-config/   # Shared ESLint configuration
│   └── typescript-config/ # Shared tsconfig bases
└── docs/                # Architecture diagrams & assets
```

---

## 🔌 WebSocket Protocol

The real-time duel engine in `apps/ws-backend` communicates over WebSockets via JSON messages:

| Direction | Event Type | Description |
|---|---|---|
| **Server → Client** | `ONLINE_USERS` | Broadcasts list of active players in the arena |
| **Client → Server** | `PLAY_GAME` | Queues player for matchmaking or challenges |
| **Server → Client** | `GAME_REQUEST` | Incoming 1v1 challenge notification banner |
| **Server → Client** | `QUESTION` | Delivers current math calculation to duelists |
| **Client → Server** | `SUBMIT_ANSWER` | Validates answer and triggers next question |
| **Server → Client** | `OPPONENT_PROGRESS` | Real-time opponent score update in active duel |

---

## 🚀 Getting Started

### Prerequisites

- [Bun](https://bun.sh/) (v1.2+)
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

Create `.env` files in their respective folders:

#### `packages/db/.env`
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/matiks?sslmode=disable"
```

#### `apps/http-backend/.env`
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/matiks?sslmode=disable"
JWT_SECRET="supersecret"
PORT=4000
```

#### `apps/ws-backend/.env`
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/matiks?sslmode=disable"
JWT_SECRET="supersecret"
PORT=8080
```

---

### 4. Push Database Schema & Generate Prisma Client

```bash
cd packages/db
bunx prisma db push
bunx prisma generate
cd ../..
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
bun run --watch index.ts

# Terminal 2: WebSocket Duel Server (Port 8080)
cd apps/ws-backend
bun run --watch index.ts

# Terminal 3: Next.js Frontend (Port 3000)
cd apps/frontend
bun dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

### 6. Inspecting the Database (Prisma Studio)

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

- **Frontend**: Next.js 15, React 19, TypeScript, Tailwind CSS, Lucide Icons
- **Backend API**: Node.js, Express, TypeScript, JWT, bcryptjs
- **Real-Time Engine**: Bun, WebSockets (`ws`)
- **Database**: PostgreSQL 16, Prisma 7 ORM
- **Monorepo Tools**: Turborepo, Bun Workspaces

---

## 📄 License

MIT License © 2026 [Sushitrashhhh](https://github.com/Sushitrashhhh)
