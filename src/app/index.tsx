import * as Haptics from 'expo-haptics';
import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAds } from '../ads/AdsProvider';
import { Banner } from '../ads/Banner';
import { ProgressRing } from '../components/ProgressRing';
import { dayKey, formatTime } from '../lib/dates';
import { totalFor, useStore } from '../lib/store';
import { formatAmount, fromDisplay, presets, toDisplay } from '../lib/units';
import { colors, radius } from '../theme';

export default function TodayScreen() {
  const { state, addDrink, removeDrink, markCelebrated } = useStore();
  const { maybeShowInterstitial } = useAds();
  const { goalMl, unit } = state.settings;
  const today = dayKey();
  const entries = state.logs[today] ?? [];
  const total = totalFor(state.logs, today);
  const remaining = Math.max(0, goalMl - total);

  const [customOpen, setCustomOpen] = useState(false);
  const [customText, setCustomText] = useState('');
  const [celebrate, setCelebrate] = useState(false);

  // Show the "goal reached" sheet once per day, the moment the goal is crossed.
  useEffect(() => {
    if (state.loaded && total >= goalMl && state.celebratedDay !== today) {
      markCelebrated(today);
      setCelebrate(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
  }, [state.loaded, total, goalMl, state.celebratedDay, today, markCelebrated]);

  const add = (ml: number) => {
    if (ml <= 0) return;
    addDrink(ml);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  };

  const submitCustom = () => {
    const value = parseFloat(customText.replace(',', '.'));
    if (!isNaN(value) && value > 0) add(fromDisplay(value, unit));
    setCustomText('');
    setCustomOpen(false);
  };

  const closeCelebration = () => {
    setCelebrate(false);
    // Natural break after a completed action: a policy-friendly moment for an interstitial.
    maybeShowInterstitial();
  };

  if (!state.loaded) return <SafeAreaView style={styles.safe} />;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Today</Text>
        <Text style={styles.subtitle}>
          {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
        </Text>

        <View style={styles.ringWrap}>
          <ProgressRing progress={total / goalMl}>
            <Text style={styles.amount}>{toDisplay(total, unit).toLocaleString()}</Text>
            <Text style={styles.ofGoal}>of {formatAmount(goalMl, unit)}</Text>
            <Text style={[styles.remaining, remaining === 0 && { color: colors.success }]}>
              {remaining === 0 ? 'Goal reached 🎉' : `${formatAmount(remaining, unit)} to go`}
            </Text>
          </ProgressRing>
        </View>

        <View style={styles.quickRow}>
          {presets(unit).map((p) => (
            <Pressable
              key={p.label}
              onPress={() => add(p.ml)}
              style={({ pressed }) => [styles.quick, pressed && styles.pressed]}
              accessibilityLabel={`Add ${p.label}`}
            >
              <Text style={styles.quickPlus}>+</Text>
              <Text style={styles.quickLabel}>{p.label}</Text>
            </Pressable>
          ))}
          <Pressable
            onPress={() => setCustomOpen(true)}
            style={({ pressed }) => [styles.quick, styles.quickAlt, pressed && styles.pressed]}
          >
            <Text style={[styles.quickPlus, { color: colors.primaryDark }]}>⋯</Text>
            <Text style={[styles.quickLabel, { color: colors.primaryDark }]}>Custom</Text>
          </Pressable>
        </View>

        <Text style={styles.section}>Today's drinks</Text>
        {entries.length === 0 ? (
          <Text style={styles.empty}>No drinks yet. Tap a button above to log one.</Text>
        ) : (
          <View style={styles.card}>
            {[...entries].reverse().map((e, i) => (
              <View key={e.id} style={[styles.row, i > 0 && styles.rowBorder]}>
                <Text style={styles.rowAmount}>{formatAmount(e.ml, unit)}</Text>
                <Text style={styles.rowTime}>{formatTime(e.at)}</Text>
                <Pressable
                  onPress={() => removeDrink(today, e.id)}
                  hitSlop={10}
                  accessibilityLabel="Delete drink"
                >
                  <Text style={styles.delete}>✕</Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <Banner />

      {/* Custom amount */}
      <Modal visible={customOpen} transparent animationType="fade" onRequestClose={() => setCustomOpen(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Add custom amount</Text>
            <View style={styles.inputRow}>
              <TextInput
                value={customText}
                onChangeText={setCustomText}
                keyboardType="decimal-pad"
                placeholder={unit === 'ml' ? '330' : '11'}
                placeholderTextColor={colors.muted}
                style={styles.input}
                autoFocus
                onSubmitEditing={submitCustom}
              />
              <Text style={styles.inputUnit}>{unit}</Text>
            </View>
            <View style={styles.sheetButtons}>
              <Pressable onPress={() => setCustomOpen(false)} style={[styles.btn, styles.btnGhost]}>
                <Text style={styles.btnGhostText}>Cancel</Text>
              </Pressable>
              <Pressable onPress={submitCustom} style={styles.btn}>
                <Text style={styles.btnText}>Add</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Goal reached */}
      <Modal visible={celebrate} transparent animationType="fade" onRequestClose={closeCelebration}>
        <View style={styles.backdrop}>
          <View style={[styles.sheet, { alignItems: 'center' }]}>
            <Text style={{ fontSize: 56 }}>🎉</Text>
            <Text style={styles.sheetTitle}>Daily goal reached!</Text>
            <Text style={styles.sheetBody}>
              You drank {formatAmount(total, unit)} today. Keep it up tomorrow to grow your streak.
            </Text>
            <Pressable onPress={closeCelebration} style={[styles.btn, { alignSelf: 'stretch' }]}>
              <Text style={styles.btnText}>Nice!</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingBottom: 32 },
  title: { fontSize: 30, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: 15, color: colors.muted, marginTop: 2 },
  ringWrap: { alignItems: 'center', marginVertical: 28 },
  amount: { fontSize: 46, fontWeight: '800', color: colors.text },
  ofGoal: { fontSize: 15, color: colors.muted, marginTop: -2 },
  remaining: { fontSize: 14, color: colors.primaryDark, marginTop: 10, fontWeight: '600' },
  quickRow: { flexDirection: 'row', gap: 10 },
  quick: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  quickAlt: { backgroundColor: colors.primarySoft },
  pressed: { opacity: 0.75, transform: [{ scale: 0.97 }] },
  quickPlus: { color: '#fff', fontSize: 20, fontWeight: '700', lineHeight: 22 },
  quickLabel: { color: '#fff', fontSize: 13, fontWeight: '600', marginTop: 2 },
  section: { fontSize: 17, fontWeight: '700', color: colors.text, marginTop: 28, marginBottom: 10 },
  empty: { color: colors.muted, fontSize: 14 },
  card: { backgroundColor: colors.card, borderRadius: radius.md, paddingHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
  rowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  rowAmount: { flex: 1, fontSize: 16, fontWeight: '600', color: colors.text },
  rowTime: { fontSize: 14, color: colors.muted, marginRight: 16 },
  delete: { fontSize: 15, color: colors.muted },
  backdrop: { flex: 1, backgroundColor: 'rgba(15,42,68,0.45)', justifyContent: 'center', padding: 24 },
  sheet: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 22 },
  sheetTitle: { fontSize: 20, fontWeight: '800', color: colors.text, marginBottom: 12 },
  sheetBody: { fontSize: 15, color: colors.muted, textAlign: 'center', marginBottom: 20, lineHeight: 21 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: 14,
  },
  input: { flex: 1, fontSize: 22, paddingVertical: 12, color: colors.text },
  inputUnit: { fontSize: 16, color: colors.muted },
  sheetButtons: { flexDirection: 'row', gap: 10, marginTop: 18 },
  btn: { flex: 1, backgroundColor: colors.primary, borderRadius: radius.sm, paddingVertical: 14, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  btnGhost: { backgroundColor: colors.primarySoft },
  btnGhostText: { color: colors.primaryDark, fontWeight: '700', fontSize: 16 },
});
