# DUO ARENA — Deployment & Hosting Guide

**Current Production Deployment:**
- Frontend (Cloudflare Pages): `https://duo-arena.pages.dev`
- 2–4P WebSocket Relay (Cloudflare Workers + Durable Objects): `wss://duo-arena-relay.godfather-douarena.workers.dev`

## Which Platform Is Better: Cloudflare Pages or Vercel?

For an **ad-supported, instant-play online multiplayer web game**, **Cloudflare Pages + Cloudflare Workers (Durable Objects)** is the better choice:

| Factor | Cloudflare Pages + Worker Relay | Vercel |
|---|---|---|
| **Free bandwidth** | **Unlimited** static bandwidth | 100 GB/month cap on Hobby |
| **Ads / commercial use** | **Allowed on Free tier** | Hobby tier restricts commercial/ad sites (requires Pro at $20/mo) |
| **Real-time WebSocket rooms** | **Native** via Durable Objects (`worker/`) | Not supported natively (you still need Cloudflare/PartyKit/Render) |
| **Global latency (India/Asia/EU/US)** | Huge edge network (300+ PoPs) | Good, smaller edge footprint |
| **Zero build step** | Deploys this folder directly | Deploys this folder directly |

> **Recommendation:** Host **both** the frontend (`duo-arena/`) on **Cloudflare Pages** and the room-code relay (`duo-arena/worker/`) on **Cloudflare Workers**. You can still use `vercel.json` if you ever want preview URLs on Vercel.

---

## Option A — Deploy to Cloudflare (Recommended)

### 1. Deploy the WebSocket Room-Code Relay
```bash
cd duo-arena/worker
npx wrangler login
npx wrangler deploy
```
Copy the deployed URL shown by Wrangler, e.g.:
`https://duo-arena-relay.<your-subdomain>.workers.dev`

Convert `https://` to `wss://`:
`wss://duo-arena-relay.<your-subdomain>.workers.dev`

Set that URL inside `src/core/online.js` (`getDefaultRelayUrl()`) **or** add a `<script>window.DUO_ARENA_RELAY_URL = "wss://...";</script>` line in `index.html`.

### 2. Deploy the Game Frontend (Cloudflare Pages)
```bash
cd duo-arena
npx wrangler pages deploy . --project-name=duo-arena
```
(Or connect your GitHub repo in the Cloudflare Dashboard → Pages → build output directory `.` with no build command.)

---

## Option B — Deploy Frontend to Vercel

```bash
cd duo-arena
npx vercel --prod
```
`vercel.json` is already configured. You will still point `DUO_ARENA_RELAY_URL` to your deployed Cloudflare Worker relay (Step A.1) for online room-code multiplayer.

---

## Enabling Ads in Production
1. Apply for **Google AdSense (H5 Games Ads)** or submit the HTML5 build to **CrazyGames / Poki / AdinPlay**.
2. If using AdSense, place your `ads.txt` file in the root of `duo-arena/`.
3. Open `src/core/ads.js`, set `enabled: true`, and paste your provider's interstitial / banner / rewarded snippet inside the marked hooks.

## Running Online Multiplayer Locally
Start both servers in two terminals:
```bash
# Terminal 1 — game frontend
python -m http.server 4173 --directory duo-arena

# Terminal 2 — zero-dependency local WebSocket relay
node duo-arena/server/dev-relay.mjs
```
Then open two tabs at `http://localhost:4173`, create a room in Tab 1, and join with the 4-letter code (or invite link) in Tab 2!
