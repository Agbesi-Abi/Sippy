import { useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAds } from '../ads/AdsProvider';
import { Banner } from '../ads/Banner';
import { AD_UNITS, STATS_UNLOCK_HOURS } from '../ads/config';
import { adsSupported, useRewardedAd } from '../ads/gma';
import { BarChart } from '../components/BarChart';
import { LockIcon } from '../components/Icons';
import { lastNDays, parseKey, shortWeekday } from '../lib/dates';
import { currentStreak, totalFor, useStore } from '../lib/store';
import { formatAmount, toDisplay } from '../lib/units';
import { colors, radius } from '../theme';

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export default function HistoryScreen() {
  const { state, unlockStats } = useStore();
  const { ready, maybeShowInterstitial } = useAds();
  const { width } = useWindowDimensions();
  const chartW = width - 40 - 32; // screen padding + card padding
  const { goalMl, unit } = state.settings;

  // Switching to History is a natural transition; pacing rules in AdsProvider keep this rare.
  useFocusEffect(
    useCallback(() => {
      maybeShowInterstitial();
    }, [maybeShowInterstitial]),
  );

  const week = useMemo(() => lastNDays(7).map((k) => ({ key: k, value: totalFor(state.logs, k) })), [state.logs]);
  const month = useMemo(() => lastNDays(30).map((k) => ({ key: k, value: totalFor(state.logs, k) })), [state.logs]);
  const streak = currentStreak(state.logs, goalMl);
  const weekAvg = week.reduce((s, d) => s + d.value, 0) / 7;
  const weekHit = week.filter((d) => d.value >= goalMl).length;

  const unlocked = state.statsUnlockedUntil > Date.now();
  const rewarded = useRewardedAd({ adUnitId: AD_UNITS.rewarded, autoLoad: ready && !unlocked });

  // Grant the reward only once the SDK confirms the user earned it, and only once per ad.
  const granted = useRef(false);
  useEffect(() => {
    if (rewarded.status === 'loading') granted.current = false;
    if (rewarded.earnedReward && !granted.current) {
      granted.current = true;
      unlockStats(STATS_UNLOCK_HOURS);
    }
  }, [rewarded.earnedReward, rewarded.status, unlockStats]);

  const monthTotal = month.reduce((s, d) => s + d.value, 0);
  const monthLogged = month.filter((d) => d.value > 0);
  const monthAvg = monthLogged.length ? monthTotal / monthLogged.length : 0;
  const monthHit = month.filter((d) => d.value >= goalMl).length;
  const best = month.reduce((a, b) => (b.value > a.value ? b : a), month[0]);

  if (!state.loaded) return <SafeAreaView style={styles.safe} />;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>History</Text>

        <View style={styles.statsRow}>
          <Stat label="Day streak" value={`${streak} 🔥`} />
          <Stat label="7-day average" value={formatAmount(weekAvg, unit)} />
          <Stat label="Goals hit" value={`${weekHit}/7`} />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Last 7 days</Text>
          <BarChart
            width={chartW}
            goal={goalMl}
            bars={week.map((d) => ({ label: shortWeekday(d.key), value: d.value }))}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Last 30 days</Text>
          {unlocked ? (
            <>
              <BarChart
                width={chartW}
                goal={goalMl}
                height={130}
                showEveryNthLabel={5}
                bars={month.map((d) => ({ label: String(parseKey(d.key).getDate()), value: d.value }))}
              />
              <View style={[styles.statsRow, { marginTop: 18, marginBottom: 0 }]}>
                <Stat label="Avg per logged day" value={formatAmount(monthAvg, unit)} />
                <Stat label="Goals hit" value={`${monthHit}/30`} />
                <Stat
                  label="Total"
                  value={unit === 'ml' ? `${(monthTotal / 1000).toFixed(1)} L` : formatAmount(monthTotal, unit)}
                />
              </View>
              {best && best.value > 0 && (
                <Text style={styles.note}>
                  Best day: {parseKey(best.key).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} with{' '}
                  {toDisplay(best.value, unit).toLocaleString()} {unit}
                </Text>
              )}
            </>
          ) : (
            <View style={styles.locked}>
              <LockIcon color={colors.primaryDark} size={28} />
              <Text style={styles.lockedText}>
                See your 30-day chart, monthly average and best day.
              </Text>
              {!adsSupported ? (
                // Expo Go has no AdMob; let the 30-day view be previewed without an ad.
                <Pressable onPress={() => unlockStats(STATS_UNLOCK_HOURS)} style={[styles.unlockBtn, styles.unlockBtnGhost]}>
                  <Text style={[styles.unlockText, { color: colors.primaryDark }]}>Ads are off in Expo Go — tap to preview</Text>
                </Pressable>
              ) : rewarded.status === 'loaded' ? (
                <Pressable onPress={() => rewarded.show()} style={styles.unlockBtn}>
                  <Text style={styles.unlockText}>Watch a short ad to unlock for {STATS_UNLOCK_HOURS}h</Text>
                </Pressable>
              ) : rewarded.status === 'no-fill' || rewarded.status === 'error' ? (
                <Pressable onPress={() => rewarded.retry()} style={[styles.unlockBtn, styles.unlockBtnGhost]}>
                  <Text style={[styles.unlockText, { color: colors.primaryDark }]}>No ad available — tap to try again</Text>
                </Pressable>
              ) : (
                <ActivityIndicator color={colors.primary} style={{ marginTop: 14 }} />
              )}
            </View>
          )}
        </View>
      </ScrollView>
      <Banner />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingBottom: 32 },
  title: { fontSize: 30, fontWeight: '800', color: colors.text, marginBottom: 16 },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  stat: { flex: 1, backgroundColor: colors.card, borderRadius: radius.md, padding: 12 },
  statValue: { fontSize: 17, fontWeight: '800', color: colors.text },
  statLabel: { fontSize: 12, color: colors.muted, marginTop: 4 },
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: 16, marginBottom: 16 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 14 },
  note: { fontSize: 13, color: colors.muted, marginTop: 12 },
  locked: { alignItems: 'center', paddingVertical: 18 },
  lockedText: { fontSize: 14, color: colors.muted, textAlign: 'center', marginTop: 10, maxWidth: 260 },
  unlockBtn: {
    marginTop: 16,
    backgroundColor: colors.primary,
    borderRadius: radius.sm,
    paddingVertical: 12,
    paddingHorizontal: 18,
  },
  unlockBtnGhost: { backgroundColor: colors.primarySoft },
  unlockText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
