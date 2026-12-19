import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { gma, useInterstitialAd } from './gma';
import { AD_UNITS, INTERSTITIAL_GRACE_MS, INTERSTITIAL_MIN_GAP_MS } from './config';

type Ads = {
  /** True once consent is gathered (where required) and the SDK is initialized. */
  ready: boolean;
  /** Users in regions like the EEA/UK must be able to change their ad consent. */
  privacyOptionsRequired: boolean;
  showPrivacyOptions: () => Promise<void>;
  /** Shows an interstitial only if one is loaded and pacing rules allow it. */
  maybeShowInterstitial: () => void;
};

const AdsContext = createContext<Ads | null>(null);

export function AdsProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [privacyOptionsRequired, setPrivacyOptionsRequired] = useState(false);
  const launchedAt = useRef(Date.now());
  const lastShownAt = useRef(0);

  // 1) Ask for consent where the law requires it (Google's UMP form), 2) init the SDK.
  useEffect(() => {
    let cancelled = false;
    if (!gma) return; // Expo Go: no AdMob, ads stay off.
    const { default: mobileAds, AdsConsent, AdsConsentPrivacyOptionsRequirementStatus, MaxAdContentRating } = gma;
    (async () => {
      let canRequest = true;
      try {
        const info = await AdsConsent.gatherConsent();
        canRequest = info.canRequestAds;
        if (!cancelled) {
          setPrivacyOptionsRequired(
            info.privacyOptionsRequirementStatus === AdsConsentPrivacyOptionsRequirementStatus.REQUIRED,
          );
        }
      } catch {
        // Consent form failed to load (e.g. offline). Fall back to existing consent state.
        try {
          canRequest = (await AdsConsent.getConsentInfo()).canRequestAds;
        } catch {
          canRequest = false;
        }
      }
      if (!canRequest || cancelled) return;
      await mobileAds().setRequestConfiguration({ maxAdContentRating: MaxAdContentRating.PG });
      await mobileAds().initialize();
      if (!cancelled) setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const interstitial = useInterstitialAd({ adUnitId: AD_UNITS.interstitial, autoLoad: ready });

  // Preload the next interstitial after one is closed or fails.
  useEffect(() => {
    if (interstitial.status === 'closed') interstitial.load();
  }, [interstitial.status, interstitial.load]);

  // Keep the latest ad state in a ref so maybeShowInterstitial has a stable identity.
  // Otherwise screens calling it on focus would re-run when the ad finishes loading
  // and show an ad the user didn't navigate into (an "unexpected" interstitial).
  const latest = useRef(interstitial);
  latest.current = interstitial;

  const maybeShowInterstitial = useCallback(() => {
    const now = Date.now();
    const ad = latest.current;
    if (ad.status !== 'loaded') return;
    if (now - launchedAt.current < INTERSTITIAL_GRACE_MS) return;
    if (now - lastShownAt.current < INTERSTITIAL_MIN_GAP_MS) return;
    lastShownAt.current = now;
    ad.show();
  }, []);

  const showPrivacyOptions = useCallback(async () => {
    try {
      await gma?.AdsConsent.showPrivacyOptionsForm();
    } catch {
      // Form not available; nothing to do.
    }
  }, []);

  const value = useMemo(
    () => ({ ready, privacyOptionsRequired, showPrivacyOptions, maybeShowInterstitial }),
    [ready, privacyOptionsRequired, showPrivacyOptions, maybeShowInterstitial],
  );
  return <AdsContext.Provider value={value}>{children}</AdsContext.Provider>;
}

export function useAds(): Ads {
  const ctx = useContext(AdsContext);
  if (!ctx) throw new Error('useAds must be used inside AdsProvider');
  return ctx;
}
