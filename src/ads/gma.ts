import { isRunningInExpoGo } from 'expo';

/**
 * Loads react-native-google-mobile-ads only where its native code exists.
 * Expo Go doesn't include AdMob, so importing it there crashes the app.
 * In Expo Go, ads are simply switched off and everything else works.
 */
type GMA = typeof import('react-native-google-mobile-ads');

export const adsSupported = !isRunningInExpoGo();

// eslint-disable-next-line @typescript-eslint/no-require-imports
export const gma: GMA | null = adsSupported ? require('react-native-google-mobile-ads') : null;

/** The slice of the full-screen ad hook result that Sippy uses. */
export type FullScreenAdState = {
  status: 'idle' | 'loading' | 'loaded' | 'showing' | 'closed' | 'no-fill' | 'error';
  earnedReward: boolean;
  show: () => void;
  load: () => void;
  retry: () => void;
};

const noop = () => {};
const STUB: FullScreenAdState = { status: 'idle', earnedReward: false, show: noop, load: noop, retry: noop };

type HookOptions = { adUnitId: string | null; autoLoad?: boolean };

// `gma` never changes while the app runs, so picking the hook once keeps the rules of hooks intact.
export const useInterstitialAd: (o: HookOptions) => FullScreenAdState = gma
  ? (o) => {
      const r = gma!.useInterstitialAd(o);
      return { status: r.status, earnedReward: false, show: r.show, load: r.load, retry: r.retry };
    }
  : () => STUB;

export const useRewardedAd: (o: HookOptions) => FullScreenAdState = gma
  ? (o) => {
      const r = gma!.useRewardedAd(o);
      return { status: r.status, earnedReward: r.earnedReward, show: r.show, load: r.load, retry: r.retry };
    }
  : () => STUB;
