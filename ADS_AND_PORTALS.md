# Monetization & Game Portal Submission Guide (Poki, CrazyGames, AdSense H5)

DUO ARENA already includes a production-ready multi-SDK adapter in [`src/core/ads.js`](./src/core/ads.js) with full lifecycle hooks (`gameplayStart`, `gameplayStop`, `happyTime`, interstitial breaks between matches, rewarded video hook, and automatic audio muting during ads).

---

## 1. Google AdSense — H5 Games Ads (On Your Own Live Site)
Best once you have your own domain (or custom domain connected to Cloudflare Pages).

1. Add a custom domain to Cloudflare Pages (e.g., `duoarena.games` or `yourdomain.com`) — AdSense generally approves custom domains faster than `.pages.dev`.
2. Apply at https://www.google.com/adsense/ and request **H5 Games Ads**.
3. Once approved, paste your publisher line into [`ads.txt`](./ads.txt):
   ```txt
   google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0
   ```
4. Add the AdSense `<script>` inside `<head>` of [`index.html`](./index.html):
   ```html
   <script async
     src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXXXXXXXX"
     crossorigin="anonymous"></script>
   ```
5. Open [`src/core/ads.js`](./src/core/ads.js) and update:
   ```js
   enabled: true,
   provider: 'adsense-h5',
   adsenseClient: 'ca-pub-XXXXXXXXXXXXXXXX',
   ```

---

## 2. Poki (Massive Traffic, Revenue Share)
Submit directly at **https://developers.poki.com/** (you submit a ZIP build or URL).

1. Include Poki's SDK in `<head>` of [`index.html`](./index.html):
   ```html
   <script src="https://game-cdn.poki.com/scripts/v2/poki-sdk.js"></script>
   ```
2. Open [`src/core/ads.js`](./src/core/ads.js) and set:
   ```js
   enabled: true,
   provider: 'poki',
   ```
3. **Note for Poki QA:**
   - Poki prefers **no external links or external ad banners** inside the game (`ads.js` automatically hides `#ad-banner-slot` when `provider === 'poki'`).
   - All `gameplayStart()` / `gameplayStop()` / `commercialBreak()` hooks are already wired in `src/main.js` and `src/core/ads.js`.
   - For Poki, you can submit **individual flagship hits** separately too (e.g., *Metro Tycoon*, *Ludo*, *Bumper Soccer*, *Air Hockey*) — single-game builds often get approved faster than a 20-game hub!

---

## 3. CrazyGames (Great for 2-Player & Online Games!)
Submit at **https://developer.crazygames.com/**.

1. Add the CrazyGames v3 SDK in `<head>` of [`index.html`](./index.html):
   ```html
   <script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>
   ```
2. In [`src/core/ads.js`](./src/core/ads.js), set:
   ```js
   enabled: true,
   provider: 'crazygames',
   ```
3. CrazyGames explicitly loves **local 2-player & online room-code multiplayer** — zip the `duo-arena/` folder (with `index.html` at the root) and upload in the Developer Portal.

---

## 4. Other HTML5 Game Portals
- **GameDistribution** (https://gamedistribution.com/) — distributes your HTML5 game across hundreds of portals for a revenue share.
- **Itch.io** (https://itch.io/) — great instant showcase & community feedback while waiting for Poki/CrazyGames review.
- **AdinPlay / Playwire** — strong RPM alternatives once you hit 50k+ monthly pageviews.

---

## Note on Online Multiplayer When Submitting to Portals
Our Cloudflare Worker WebSocket relay (`worker/`) works from **any origin** (including Poki, CrazyGames, and your own Cloudflare Pages domain) because it sets CORS/WebSocket acceptance cleanly without restricting origins.
