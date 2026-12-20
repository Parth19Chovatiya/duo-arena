// Multi-Provider Ad & Game Portal SDK Adapter
// Supports: Google AdSense (H5 Games Ads), Poki, CrazyGames, and AdinPlay.
// To activate ads in production:
//   1. Set `enabled: true` and `provider` below.
//   2. Load the matching provider <script> tag in index.html (see ADS_AND_PORTALS.md).
//   3. For AdSense H5, paste your publisher line into ads.txt at the repo root.

export const AD_CONFIG = {
  enabled: false,          // Flip true once approved by your ad provider or portal
  provider: 'none',        // 'poki' | 'crazygames' | 'adsense-h5' | 'adinplay' | 'none'
  adsenseClient: '',       // e.g. 'ca-pub-XXXXXXXXXXXXXXXX' (used with adsense-h5)
  interstitialEvery: 2,    // At most 1 interstitial every N finished matches (never mid-game)
  minCooldownSec: 75,      // Minimum seconds between interstitial breaks
  testMode: false,         // Sets AdSense adTest='on' / logs SDK calls while testing
};

let matchesSinceAd = 0;
let lastAdAt = 0;
let gameplayActive = false;
let initialized = false;
let muteCallback = null;

function setAdMuted(muted) {
  try { muteCallback?.(muted); } catch {}
}

export const ads = {
  async init({ onAudioMute } = {}) {
    if (initialized) return;
    initialized = true;
    if (typeof onAudioMute === 'function') muteCallback = onAudioMute;
    if (!AD_CONFIG.enabled || AD_CONFIG.provider === 'none') return;

    // Only show HTML banner slot for self-hosted web ad networks
    if (AD_CONFIG.provider === 'adsense-h5' || AD_CONFIG.provider === 'adinplay') {
      const slot = document.getElementById('ad-banner-slot');
      if (slot) slot.classList.remove('hidden');
    }

    try {
      if (AD_CONFIG.provider === 'poki' && window.PokiSDK) {
        await window.PokiSDK.init();
        window.PokiSDK.gameLoadingFinished?.();
      } else if (AD_CONFIG.provider === 'crazygames' && window.CrazyGames?.SDK) {
        await window.CrazyGames.SDK.init();
        window.CrazyGames.SDK.game?.loadingStart?.();
        window.CrazyGames.SDK.game?.loadingStop?.();
      } else if (AD_CONFIG.provider === 'adsense-h5') {
        window.adsbygoogle = window.adsbygoogle || [];
        window.adBreak = window.adConfig = function (o) { window.adsbygoogle.push(o); };
        window.adConfig({
          preloadAdBreaks: 'on',
          sound: 'on',
          ...(AD_CONFIG.testMode ? { adTest: 'on' } : {}),
        });
      }
    } catch (err) {
      console.warn('[ads] SDK init skipped:', err);
    }
  },

  // Required lifecycle signals for Poki & CrazyGames certification
  gameplayStart() {
    if (gameplayActive) return;
    gameplayActive = true;
    if (!AD_CONFIG.enabled) return;
    try {
      if (AD_CONFIG.provider === 'poki') window.PokiSDK?.gameplayStart?.();
      else if (AD_CONFIG.provider === 'crazygames') window.CrazyGames?.SDK?.game?.gameplayStart?.();
    } catch {}
  },

  gameplayStop() {
    if (!gameplayActive) return;
    gameplayActive = false;
    if (!AD_CONFIG.enabled) return;
    try {
      if (AD_CONFIG.provider === 'poki') window.PokiSDK?.gameplayStop?.();
      else if (AD_CONFIG.provider === 'crazygames') window.CrazyGames?.SDK?.game?.gameplayStop?.();
    } catch {}
  },

  happyTime() {
    if (!AD_CONFIG.enabled) return;
    try {
      if (AD_CONFIG.provider === 'crazygames') window.CrazyGames?.SDK?.game?.happytime?.();
    } catch {}
  },

  inviteLink(params = {}) {
    if (!AD_CONFIG.enabled || AD_CONFIG.provider !== 'crazygames') return null;
    try {
      return window.CrazyGames?.SDK?.game?.inviteLink?.(params) || null;
    } catch {
      return null;
    }
  },

  onMatchFinished() {
    this.gameplayStop();
    this.happyTime();
    if (!AD_CONFIG.enabled || AD_CONFIG.provider === 'none') return;
    matchesSinceAd++;
    const now = Date.now();
    if (
      matchesSinceAd >= AD_CONFIG.interstitialEvery &&
      now - lastAdAt >= AD_CONFIG.minCooldownSec * 1000
    ) {
      matchesSinceAd = 0;
      lastAdAt = now;
      this.showInterstitial('match_end');
    }
  },

  async showInterstitial(placement = 'match_end') {
    if (!AD_CONFIG.enabled || AD_CONFIG.provider === 'none') return false;
    setAdMuted(true);
    try {
      if (AD_CONFIG.provider === 'poki' && window.PokiSDK?.commercialBreak) {
        await window.PokiSDK.commercialBreak();
        return true;
      }
      if (AD_CONFIG.provider === 'crazygames' && window.CrazyGames?.SDK?.ad?.requestAd) {
        await new Promise((resolve) => {
          window.CrazyGames.SDK.ad.requestAd('midgame', {
            adStarted: () => setAdMuted(true),
            adFinished: resolve,
            adError: resolve,
          });
        });
        return true;
      }
      if (AD_CONFIG.provider === 'adsense-h5' && typeof window.adBreak === 'function') {
        await new Promise((resolve) => {
          window.adBreak({
            type: 'next',
            name: placement,
            beforeAd: () => setAdMuted(true),
            afterAd: () => setAdMuted(false),
            adBreakDone: resolve,
          });
        });
        return true;
      }
      console.debug('[ads] interstitial hook:', AD_CONFIG.provider, placement);
      return true;
    } catch (err) {
      console.warn('[ads] interstitial failed:', err);
      return false;
    } finally {
      setAdMuted(false);
    }
  },

  async showRewarded(onReward, placement = 'reward_bonus') {
    if (!AD_CONFIG.enabled || AD_CONFIG.provider === 'none') {
      onReward?.();
      return true;
    }
    setAdMuted(true);
    try {
      if (AD_CONFIG.provider === 'poki' && window.PokiSDK?.rewardedBreak) {
        const earned = await window.PokiSDK.rewardedBreak();
        if (earned) onReward?.();
        return Boolean(earned);
      }
      if (AD_CONFIG.provider === 'crazygames' && window.CrazyGames?.SDK?.ad?.requestAd) {
        const earned = await new Promise((resolve) => {
          window.CrazyGames.SDK.ad.requestAd('rewarded', {
            adStarted: () => setAdMuted(true),
            adFinished: () => resolve(true),
            adError: () => resolve(false),
          });
        });
        if (earned) onReward?.();
        return earned;
      }
      if (AD_CONFIG.provider === 'adsense-h5' && typeof window.adBreak === 'function') {
        const earned = await new Promise((resolve) => {
          let rewarded = false;
          window.adBreak({
            type: 'reward',
            name: placement,
            beforeAd: () => setAdMuted(true),
            beforeReward: (showAdFn) => showAdFn(),
            adViewed: () => { rewarded = true; },
            adDismissed: () => { rewarded = false; },
            afterAd: () => setAdMuted(false),
            adBreakDone: () => resolve(rewarded),
          });
        });
        if (earned) onReward?.();
        return earned;
      }
      onReward?.();
      return true;
    } catch (err) {
      console.warn('[ads] rewarded failed:', err);
      return false;
    } finally {
      setAdMuted(false);
    }
  },
};
