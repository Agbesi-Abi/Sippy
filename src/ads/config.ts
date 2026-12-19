/**
 * Paste your real AdMob ad unit IDs here (AdMob → Apps → Sippy → Ad units).
 * While they are empty, or while running a development build, Google's test
 * ads are used, so you can never get banned for clicking your own ads.
 */
const PRODUCTION_UNITS = {
  banner: '', // e.g. 'ca-app-pub-1234567890123456/1111111111'
  interstitial: '',
  rewarded: '',
};

/** Google's official Android test ad units. */
const TEST_UNITS = {
  banner: 'ca-app-pub-3940256099942544/9214589741',
  interstitial: 'ca-app-pub-3940256099942544/1033173712',
  rewarded: 'ca-app-pub-3940256099942544/5224354917',
};

function pick(real: string, test: string): string {
  return __DEV__ || !real ? test : real;
}

export const AD_UNITS = {
  banner: pick(PRODUCTION_UNITS.banner, TEST_UNITS.banner),
  interstitial: pick(PRODUCTION_UNITS.interstitial, TEST_UNITS.interstitial),
  rewarded: pick(PRODUCTION_UNITS.rewarded, TEST_UNITS.rewarded),
};

/** Policy-safe pacing for full-screen ads. */
export const INTERSTITIAL_MIN_GAP_MS = 3 * 60 * 1000; // at most one every 3 minutes
export const INTERSTITIAL_GRACE_MS = 60 * 1000; // none in the first minute after launch

/** How long one rewarded ad unlocks 30-day stats. */
export const STATS_UNLOCK_HOURS = 24;
