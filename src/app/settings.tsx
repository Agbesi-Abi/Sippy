import Constants from 'expo-constants';
import React from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAds } from '../ads/AdsProvider';
import { formatHour } from '../lib/dates';
import { reminderHours, requestPermission } from '../lib/reminders';
import { useStore } from '../lib/store';
import { formatAmount, fromDisplay, type Unit } from '../lib/units';
import { colors, radius } from '../theme';

function Stepper({ value, onMinus, onPlus }: { value: string; onMinus: () => void; onPlus: () => void }) {
  return (
    <View style={styles.stepper}>
      <Pressable onPress={onMinus} style={styles.stepBtn} hitSlop={6}>
        <Text style={styles.stepTxt}>−</Text>
      </Pressable>
      <Text style={styles.stepValue}>{value}</Text>
      <Pressable onPress={onPlus} style={styles.stepBtn} hitSlop={6}>
        <Text style={styles.stepTxt}>+</Text>
      </Pressable>
    </View>
  );
}

function Segmented<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { label: string; value: T }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.segment}>
      {options.map((o) => (
        <Pressable
          key={String(o.value)}
          onPress={() => onChange(o.value)}
          style={[styles.segItem, o.value === value && styles.segActive]}
        >
          <Text style={[styles.segTxt, o.value === value && styles.segTxtActive]}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export default function SettingsScreen() {
  const { state, updateSettings, resetAll } = useStore();
  const { privacyOptionsRequired, showPrivacyOptions } = useAds();
  const s = state.settings;
  const step = s.unit === 'ml' ? 250 : fromDisplay(8, 'oz');
  const clampHour = (h: number) => (h + 24) % 24;

  const toggleReminders = async (on: boolean) => {
    if (on) {
      const granted = await requestPermission();
      if (!granted) {
        Alert.alert(
          'Notifications are off',
          'To get water reminders, allow notifications for Sippy in your phone settings.',
        );
        return;
      }
    }
    updateSettings({ remindersOn: on });
  };

  const confirmReset = () =>
    Alert.alert('Reset all data?', 'This deletes your drink history and settings. It cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: resetAll },
    ]);

  const times = reminderHours(s);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Settings</Text>

        <Text style={styles.section}>Goal</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.label}>Daily goal</Text>
            <Stepper
              value={formatAmount(s.goalMl, s.unit)}
              onMinus={() => updateSettings({ goalMl: Math.max(500, s.goalMl - step) })}
              onPlus={() => updateSettings({ goalMl: Math.min(6000, s.goalMl + step) })}
            />
          </View>
          <View style={[styles.row, styles.rowBorder]}>
            <Text style={styles.label}>Units</Text>
            <Segmented<Unit>
              options={[
                { label: 'ml', value: 'ml' },
                { label: 'oz', value: 'oz' },
              ]}
              value={s.unit}
              onChange={(unit) => updateSettings({ unit })}
            />
          </View>
        </View>
        <Text style={styles.hint}>
          A common starting point is about 2 L (68 oz) a day. Needs vary with body size, activity and climate.
        </Text>

        <Text style={styles.section}>Reminders</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.label}>Remind me to drink</Text>
            <Switch
              value={s.remindersOn}
              onValueChange={toggleReminders}
              trackColor={{ true: colors.primary, false: colors.track }}
              thumbColor="#fff"
            />
          </View>
          {s.remindersOn && (
            <>
              <View style={[styles.row, styles.rowBorder]}>
                <Text style={styles.label}>Every</Text>
                <Segmented<number>
                  options={[1, 2, 3].map((h) => ({ label: `${h}h`, value: h }))}
                  value={s.reminderEveryHours}
                  onChange={(reminderEveryHours) => updateSettings({ reminderEveryHours })}
                />
              </View>
              <View style={[styles.row, styles.rowBorder]}>
                <Text style={styles.label}>Wake up</Text>
                <Stepper
                  value={formatHour(s.wakeHour)}
                  onMinus={() => updateSettings({ wakeHour: clampHour(s.wakeHour - 1) })}
                  onPlus={() => updateSettings({ wakeHour: clampHour(s.wakeHour + 1) })}
                />
              </View>
              <View style={[styles.row, styles.rowBorder]}>
                <Text style={styles.label}>Bedtime</Text>
                <Stepper
                  value={formatHour(s.sleepHour)}
                  onMinus={() => updateSettings({ sleepHour: clampHour(s.sleepHour - 1) })}
                  onPlus={() => updateSettings({ sleepHour: clampHour(s.sleepHour + 1) })}
                />
              </View>
            </>
          )}
        </View>
        {s.remindersOn && (
          <Text style={styles.hint}>
            {times.length
              ? `You'll be reminded at ${times.map(formatHour).join(', ')}.`
              : 'No reminder times fit between your wake-up time and bedtime.'}
          </Text>
        )}

        <Text style={styles.section}>Privacy & data</Text>
        <View style={styles.card}>
          {privacyOptionsRequired && (
            <Pressable onPress={showPrivacyOptions} style={styles.row}>
              <Text style={styles.label}>Ad privacy choices</Text>
              <Text style={styles.chev}>›</Text>
            </Pressable>
          )}
          <Pressable onPress={confirmReset} style={[styles.row, privacyOptionsRequired && styles.rowBorder]}>
            <Text style={[styles.label, { color: colors.danger }]}>Reset all data</Text>
          </Pressable>
        </View>
        <Text style={styles.hint}>Your drink history is stored only on this phone.</Text>

        <Text style={styles.version}>Sippy v{Constants.expoConfig?.version ?? '1.0.0'}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingBottom: 40 },
  title: { fontSize: 30, fontWeight: '800', color: colors.text, marginBottom: 8 },
  section: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: 22,
    marginBottom: 8,
  },
  card: { backgroundColor: colors.card, borderRadius: radius.md, paddingHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 56 },
  rowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  label: { fontSize: 16, color: colors.text, flexShrink: 1 },
  hint: { fontSize: 13, color: colors.muted, marginTop: 8, lineHeight: 18 },
  chev: { fontSize: 22, color: colors.muted },
  stepper: { flexDirection: 'row', alignItems: 'center' },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTxt: { fontSize: 20, color: colors.primaryDark, fontWeight: '700', lineHeight: 22 },
  stepValue: { minWidth: 86, textAlign: 'center', fontSize: 15, fontWeight: '600', color: colors.text },
  segment: { flexDirection: 'row', backgroundColor: colors.track, borderRadius: 10, padding: 3 },
  segItem: { paddingVertical: 6, paddingHorizontal: 14, borderRadius: 8 },
  segActive: { backgroundColor: colors.card },
  segTxt: { fontSize: 14, color: colors.muted, fontWeight: '600' },
  segTxtActive: { color: colors.primaryDark },
  version: { textAlign: 'center', color: colors.muted, fontSize: 12, marginTop: 28 },
});
