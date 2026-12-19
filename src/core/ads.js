// Ad Monetization Adapter — Ready for Google AdSense (H5 Games Ads), CrazyGames, Poki, or AdinPlay.
// Flip `enabled: true` and drop your provider SDK inside the marked hooks when publishing online.

export const AD_CONFIG = {
  enabled: false,          // Set true in production once your ad provider approves your domain
  provider: 'none',        // 'adsense-h5' | 'crazygames' | 'poki' | 'adinplay' | 'none'
  interstitialEvery: 3,    // Show at most 1 interstitial every N finished matches (never mid-game!)
  minCooldownSec: 90,      // Minimum seconds between interstitials
};

let matchesSinceAd = 0;
let lastAdAt = 0;

export const ads = {
  init() {
    if (!AD_CONFIG.enabled) return;
    // Show banner container when ads are turned on
    const slot = document.getElementById('ad-banner-slot');
    if (slot) slot.classList.remove('hidden');

    // Example provider init hooks:
    // if (AD_CONFIG.provider === 'adsense-h5') { window.adsbygoogle = window.adsbygoogle || []; }
  },

  onMatchFinished() {
    if (!AD_CONFIG.enabled) return;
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

  showInterstitial(placement = 'match_end') {
    if (!AD_CONFIG.enabled) return Promise.resolve(false);
    // Plug in provider call here, e.g.:
    // AdSense H5 Games Ads: window.adBreak?.({ type: 'next', name: placement });
    // CrazyGames: window.CrazyGames?.SDK?.ad?.requestAd('midgame');
    // Poki: window.PokiSDK?.commercialBreak();
    console.debug('[ads] interstitial hook:', placement);
    return Promise.resolve(true);
  },

  showRewarded(onReward) {
    if (!AD_CONFIG.enabled) {
      onReward?.();
      return Promise.resolve(true);
    }
    // Plug in rewarded video call here and invoke onReward() only when completed.
    onReward?.();
    return Promise.resolve(true);
  },
};
