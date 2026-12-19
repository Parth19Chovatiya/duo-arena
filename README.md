# DUO ARENA — Instant 2-Player & Online Web Games

19 original, fast, zero-download party games built with HTML5 Canvas 2D, ES Modules, and procedural Web Audio — optimized for **PC, laptop, tablet, and mobile (portrait & landscape)**.

## Features
- **19 Original Mini-Games** across **Arcade**, **Board**, and **Reflex** categories:
  - *Board:* Metro Tycoon (24-tile 2.5D Business game with Bank/Loans/Debt, Mortgages & Live Trading!), Tic-Tac-Toe, Connect 4, Dots & Boxes, Memory Duel, Rock Paper Scissors, Checkers
  - *Arcade:* Air Hockey, Pong Pulse, Sumo Clash, Tank Duel, Neon Snakes, Penalty Kick, Bumper Soccer, Beach Volley
  - *Reflex:* Reaction Duel, Tug of War, Math Blitz, Whack-a-Bot
- **4 Ways to Play:** Local 2-Player, vs AI (`Chill` / `Balanced` / `Fierce`), **Cup Mode** (3- or 5-game series), and **Online Room-Code Multiplayer** (11 online-ready games via `?room=CODE` invite links).
- **PC, Laptop & Mobile Optimized:**
  - Dual keyboard support (`WASD` + `Arrows` for Red in 1P vs AI; `WASD` vs `Arrows` in 2P)
  - Shortcuts: `P` / `Esc` (pause), `M` (mute), `R` (restart on pause/victory), `Enter` (rematch)
  - Fullscreen toggle, `100dvh` safe-area layout, automatic top/bottom portrait layouts on phones, and translucent on-screen touch controls (`D-pad` / `FIRE` / `DASH` / `KICK` / `JUMP`)
- **Monetization Ready:** Built-in `src/core/ads.js` adapter for Google AdSense H5 Games Ads, CrazyGames, Poki, or AdinPlay.

## Local Development
```bash
# 1. Serve the web game
python -m http.server 4173

# 2. (Optional) Start the zero-dependency WebSocket room relay for online play
node server/dev-relay.mjs
```
Open `http://localhost:4173` in Chrome.

## Deployment
See [DEPLOY.md](./DEPLOY.md) for **Cloudflare Pages + Durable Objects Worker** (recommended) and **Vercel** instructions.
