import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../theme';
import { useAds } from './AdsProvider';
import { AD_UNITS } from './config';
import { gma } from './gma';

/**
 * Anchored adaptive banner. It sits in its own strip above the tab bar,
 * away from buttons, so it doesn't attract accidental taps.
 */
export function Banner() {
  const { ready } = useAds();
  const [failed, setFailed] = useState(false);
  if (!gma || !ready || failed) return null;
  const { BannerAd, BannerAdSize } = gma;
  return (
    <View style={styles.wrap}>
      <BannerAd
        unitId={AD_UNITS.banner}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        onAdFailedToLoad={() => setFailed(true)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    paddingTop: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.bg,
  },
});
