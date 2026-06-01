# 🚂 Mexican Train Dominoes: Casino Edition

Welcome to **Mexican Train Dominoes: Casino Edition** — a beautiful, immersive, browser-based implementation of the classic domino game, styled like a first-person blackjack table at a premium casino.

This application supports both **Single-Player vs. Deterministic AI (1-8 opponents)** and **Realtime Multiplayer (2-8 players)**, complete with server-authoritative state synchronization, elegant perspective coordinates, zero-dependency synthesized audio, and a robust room lobby system.

---

## 🎨 Immersive Casino Aesthetics & Design

The entire UI has been built from scratch using a custom, high-fidelity design system that simulates a live card room:
1. **Curated Poker Felt**: A rich, radial-gradient green felt table, textured with subtle SVG noise overlays, and bounded by a deep wood-leather border with golden trims.
2. **Perspective Layout Engine**: A custom coordinate layout system that positions elements dynamically. AI players are distributed clockwise along a radial semi-circle rim, while your POV position is seated at the very bottom.
3. **3D Domino Hand Tray**: Player dominoes sit in a 3D tilted tray. Hovering over a domino lifts and aligns it forward with smooth micro-animations. Invalid plays trigger a responsive table "soft-shake" feedback animation.
4. **Trigonometric Train Chains**: Connecting train lines branch outward radially from the center Double-12 engine hub towards each player's seat, while the shared **Mexican Train** runs horizontally. Dominoes are rotated and laid sequentially along these vectors to simulate physical layout paths.
5. **Zero-Dependency Synthesized Audio**: Leverages the native HTML5 **Web Audio API** to dynamically synthesize realistic wood-bone clicking sounds, felt sliding cards, buzz alerts, and jackpot victory chimes on the fly without downloading any audio file assets!

---

## 🏗️ Monorepo Folder Structure

```
mexican-train-dominoes/
├── package.json                   # Root orchestrator for monorepo dev scripts
├── README.md                      # Setup and rulebook guide
├── client/                        # React Frontend (Vite + CSS Modules)
│   ├── package.json
│   ├── index.html
│   ├── src/
│   │   ├── main.jsx               # Entrypoint loading styles & App
│   │   ├── App.jsx                # Main Screen Router, Web Audio, and Socket Sync Hooks
│   │   ├── index.css              # Glassmorphism, 3D felt transforms, and animations
│   │   ├── components/
│   │   │   ├── CasinoTable.jsx    # felt table coordinate layouts, histories, & scoreboard
│   │   │   ├── PlayerSeat.jsx     # AI difficulty metadata overlays
│   │   │   ├── TrainLine.jsx      # Vector coordinate connectors & rotated domino chain
│   │   │   ├── DominoHand.jsx     # 3D tilted card tray
│   │   │   ├── DominoTile.jsx     # Colored bone-white pips & legibility numbers
│   │   │   └── GameLobby.jsx      # Host AI seats join list & start matches controls
│   │   └── utils/
│   │       ├── gameEngine.js      # shared deterministic rules & state machine
│   │       └── ai.js              # Easy, Medium, and Hard AI strategies
└── server/                        # Node.js + Express + Socket.io Server
    ├── package.json
    ├── server.js                  # Authoritative rooms lobby & recursive AI turn engine
    ├── gameEngine.js              # server copy of shared rules
    └── ai.js                      # server copy of shared AI intelligence
```

---

## 🚀 How to Run Locally

Because global Node.js / NPM was absent, the project includes a dedicated, portable standalone Node environment inside `/Users/matthewmonteiro/.gemini/antigravity/scratch/node-env` which will run all servers.

### Step 1: Run the Monorepo Development Servers
From the root directory (`/Users/matthewmonteiro/.gemini/antigravity/scratch/mexican-train-dominoes`), run the following command to start both the **React Client** and the **Socket.io Server** concurrently:

```bash
# Add the local Node environment to PATH and launch concurrent dev servers
PATH="/Users/matthewmonteiro/.gemini/antigravity/scratch/node-env/bin:$PATH" npm run dev
```

This will concurrently boot:
- 🌐 **Vite Client**: Running at [http://localhost:5173](http://localhost:5173)
- 🔌 **Socket.io Server**: Running at [http://localhost:3000](http://localhost:3000)

---

## 🌐 Multiplayer Setup Guide

To play with friends or test multiple players:
1. Open [http://localhost:5173](http://localhost:5173) in your primary browser window.
2. Enter your player name and click **Play With Friends Online**.
3. Click **Create Private Game Room**. You will be assigned a unique **4-Letter Room Pin** (e.g., `ABCD`).
4. To simulate a second player:
   - Open a new **Incognito Browser Window** or a different browser (Safari, Chrome).
   - Go to [http://localhost:5173](http://localhost:5173), enter a different player name, select online mode, enter the **Room Pin**, and click **Join Room**.
5. As the **Host** (in the primary window), you can:
   - Mix human players with AI players by choosing a difficulty and clicking **+ Seat AI**.
   - Click **Start Domino Match** once seats are filled!
6. The server will orchestrate the turns authoritatively. If an AI's turn is active, the server will recursively execute its play after a `1.5 second` dealer delay to provide a natural casino rhythm!

---

## 🤖 Game Rules Implemented
- **Engine Start**: Round 1 begins with `[12|12]`. The next round advances to `[11|11]`, and so on, down to `[0|0]`.
- **Double Rules**: Playing a double gives an immediate extra turn. If the double remains unsatisfied, the next player must satisfy it or draw. No other trains can be played on while a double is active.
- **Train Marker**: If a player draws and cannot play, their train is marked **Open** (`🔓`), allowing others to play on it. It closes automatically when the owner makes a valid play on their own train.
- **Automatic Saves**: Local single-player games are saved in LocalStorage upon every play, enabling seamless resumes.
