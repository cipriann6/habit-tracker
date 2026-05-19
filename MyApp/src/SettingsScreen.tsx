import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from './AppContext';
import { useAuth } from './AuthContext';
import { formatTime, getChallengeStatus, toDateStr, updateCompletion } from './utils';
import { requestPermission, scheduleAllNotifications, cancelReminders } from './notifications';
import { forceRefreshNudge, getReflectionSummary, clearCoachingCache } from './lib/aiCoach';
import { COLORS, DARK_COLORS } from './theme';
import { Habit } from './types';

const MORNING_OPTIONS = ['05:00', '06:00', '07:00', '08:00', '09:00', '10:00'];
const EVENING_OPTIONS = ['17:00', '18:00', '19:00', '20:00', '21:00', '22:00'];
const HABIT_TIME_OPTIONS = [
  '06:00', '07:00', '08:00', '09:00', '10:00', '11:00',
  '12:00', '13:00', '15:00', '17:00', '18:00', '19:00', '20:00', '21:00',
];

export function SettingsScreen() {
  const {
    habits, saveHabits,
    notificationsEnabled, morningTime, eveningTime, saveSettings,
    isDarkMode, toggleDarkMode,
    devOffset, setDevOffset,
    resetAllData,
  } = useApp();
  const { user, signOut } = useAuth();
  const C = isDarkMode ? DARK_COLORS : COLORS;
  const [toggling, setToggling] = useState(false);
  const [aiOutput, setAiOutput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  async function toggleNotifications(enabled: boolean) {
    if (toggling) return;
    setToggling(true);
    if (enabled) {
      const granted = await requestPermission();
      if (!granted) {
        Alert.alert('Permission needed', 'Enable notifications for this app in your device Settings.');
        setToggling(false);
        return;
      }
      await scheduleAllNotifications(habits, morningTime, eveningTime);
      saveSettings({ notificationsEnabled: true });
    } else {
      await cancelReminders();
      saveSettings({ notificationsEnabled: false });
    }
    setToggling(false);
  }

  function pickTime(title: string, options: string[], current: string, onPick: (t: string) => void) {
    Alert.alert(title, `Current: ${formatTime(current)}`, [
      ...options.map(t => ({ text: formatTime(t), onPress: () => onPick(t) })),
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  async function onMorningPick(t: string) {
    saveSettings({ morningTime: t });
    if (notificationsEnabled) await scheduleAllNotifications(habits, t, eveningTime);
  }

  async function onEveningPick(t: string) {
    saveSettings({ eveningTime: t });
    if (notificationsEnabled) await scheduleAllNotifications(habits, morningTime, t);
  }

  async function pickHabitTime(habit: Habit) {
    const clearOption = habit.notificationTime
      ? [{ text: 'Remove reminder', onPress: () => updateHabitTime(habit, null) }]
      : [];
    Alert.alert(`${habit.emoji} ${habit.name}`, 'Set a daily reminder for this habit', [
      ...clearOption,
      ...HABIT_TIME_OPTIONS.map(t => ({ text: formatTime(t), onPress: () => updateHabitTime(habit, t) })),
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  async function updateHabitTime(habit: Habit, time: string | null) {
    const updated = habits.map(h => h.id === habit.id ? { ...h, notificationTime: time } : h);
    saveHabits(updated);
    if (notificationsEnabled) await scheduleAllNotifications(updated, morningTime, eveningTime);
  }

  function simulate30DaysFull() {
    if (habits.length === 0) { Alert.alert('No habits', 'Add some habits first.'); return; }
    const today = new Date();
    const updatedHabits = habits.map(habit => {
      let completions = [...habit.completions];
      for (let i = 0; i < 30; i++) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        completions = updateCompletion(completions, toDateStr(d), habit.targetCount);
      }
      return { ...habit, completions };
    });
    saveHabits(updatedHabits);
    Alert.alert('Done!', '30 days of 100% completion added to all habits.');
  }

  function simulate30DaysMixed() {
    if (habits.length === 0) { Alert.alert('No habits', 'Add some habits first.'); return; }
    const today = new Date();
    const updatedHabits = habits.map(habit => {
      let completions = [...habit.completions];
      for (let i = 0; i < 30; i++) {
        if (i % 2 === 0) {
          const d = new Date(today);
          d.setDate(d.getDate() - i);
          completions = updateCompletion(completions, toDateStr(d), habit.targetCount);
        }
      }
      return { ...habit, completions };
    });
    saveHabits(updatedHabits);
    Alert.alert('Done!', '~50% mixed completion over 30 days added to all habits.');
  }

  function simulateChallengeComplete() {
    const activeChallenge = habits.find(h => {
      const s = getChallengeStatus(h);
      return s && !s.isComplete && !s.isExpired;
    });
    if (!activeChallenge || !activeChallenge.challengeStartDate || !activeChallenge.challengeDays) {
      Alert.alert('No active challenge', 'Create a habit with a challenge first.');
      return;
    }
    let completions = [...activeChallenge.completions];
    for (let i = 0; i < activeChallenge.challengeDays; i++) {
      const d = new Date(activeChallenge.challengeStartDate + 'T00:00:00');
      d.setDate(d.getDate() + i);
      completions = updateCompletion(completions, toDateStr(d), activeChallenge.targetCount);
    }
    const updatedHabits = habits.map(h => h.id === activeChallenge.id ? { ...h, completions } : h);
    saveHabits(updatedHabits);
    setDevOffset(activeChallenge.challengeDays - 1);
    Alert.alert(
      '🏆 Challenge complete!',
      `All ${activeChallenge.challengeDays} days filled for "${activeChallenge.emoji} ${activeChallenge.name}". Go to Today tab to see the result.`,
    );
  }

  function simulateChallengeSetup() {
    const activeChallenge = habits.find(h => {
      const s = getChallengeStatus(h);
      return s && !s.isComplete && !s.isExpired;
    });
    if (!activeChallenge || !activeChallenge.challengeStartDate || !activeChallenge.challengeDays) {
      Alert.alert('No active challenge', 'Create a habit with a challenge first.');
      return;
    }
    let completions = [...activeChallenge.completions];
    for (let i = 0; i < activeChallenge.challengeDays - 1; i++) {
      const d = new Date(activeChallenge.challengeStartDate + 'T00:00:00');
      d.setDate(d.getDate() + i);
      completions = updateCompletion(completions, toDateStr(d), activeChallenge.targetCount);
    }
    const updatedHabits = habits.map(h => h.id === activeChallenge.id ? { ...h, completions } : h);
    saveHabits(updatedHabits);
    const lastDay = activeChallenge.challengeDays - 1;
    setDevOffset(lastDay);
    Alert.alert(
      '🎯 Ready to test!',
      `Days 1–${lastDay} are filled. Date is now set to day ${activeChallenge.challengeDays}.\n\nGo to Today tab and tap "${activeChallenge.emoji} ${activeChallenge.name}" to trigger the challenge celebration!`,
    );
  }

  async function runAiTest(type: 'nudge' | 'week' | 'month') {
    setAiLoading(true);
    setAiOutput('');
    try {
      const msg = type === 'nudge'
        ? await forceRefreshNudge()
        : await getReflectionSummary(type === 'week' ? 'week' : 'month', true);
      setAiOutput(msg);
    } catch (err: any) {
      setAiOutput(`Error: ${err.message}`);
    } finally {
      setAiLoading(false);
    }
  }

  function resetAll() {
    Alert.alert('Reset all data', 'Deletes all habits and resets progress. Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset',
        style: 'destructive',
        onPress: () => {
          cancelReminders();
          resetAllData();
        },
      },
    ]);
  }

  const simulatedDate = (() => {
    const d = new Date();
    d.setDate(d.getDate() + devOffset);
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  })();

  const divider = <View style={[styles.divider, { backgroundColor: C.rowDivider }]} />;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.screenTitle, { color: C.dark }]}>Settings</Text>

        {/* Appearance */}
        <Text style={[styles.sectionLabel, { color: C.gray }]}>Appearance</Text>
        <View style={[styles.card, { backgroundColor: C.card }]}>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: C.dark }]}>Dark mode</Text>
              <Text style={[styles.rowSub, { color: C.gray }]}>Easy on the eyes at night</Text>
            </View>
            <Switch
              value={isDarkMode}
              onValueChange={toggleDarkMode}
              trackColor={{ true: COLORS.purple }}
              thumbColor="#fff"
            />
          </View>
        </View>

        {/* Notifications */}
        <Text style={[styles.sectionLabel, { color: C.gray }]}>Notifications</Text>
        <View style={[styles.card, { backgroundColor: C.card }]}>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: C.dark }]}>Daily reminders</Text>
              <Text style={[styles.rowSub, { color: C.gray }]}>Morning & evening nudges</Text>
            </View>
            <Switch
              value={notificationsEnabled}
              onValueChange={toggleNotifications}
              trackColor={{ true: COLORS.purple }}
              thumbColor="#fff"
              disabled={toggling}
            />
          </View>

          {notificationsEnabled && (
            <>
              {divider}
              <TouchableOpacity
                style={styles.row}
                onPress={() => pickTime('Morning reminder', MORNING_OPTIONS, morningTime, onMorningPick)}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.rowTitle, { color: C.dark }]}>Morning reminder</Text>
                  <Text style={[styles.rowSub, { color: C.gray }]}>Start your day</Text>
                </View>
                <Text style={styles.timeChip}>{formatTime(morningTime)}</Text>
              </TouchableOpacity>

              {divider}
              <TouchableOpacity
                style={styles.row}
                onPress={() => pickTime('Evening reminder', EVENING_OPTIONS, eveningTime, onEveningPick)}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.rowTitle, { color: C.dark }]}>Evening reminder</Text>
                  <Text style={[styles.rowSub, { color: C.gray }]}>Evening check-in</Text>
                </View>
                <Text style={styles.timeChip}>{formatTime(eveningTime)}</Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        {notificationsEnabled && habits.length > 0 && (
          <>
            <Text style={[styles.sectionLabel, { color: C.gray }]}>Per-Habit Reminders</Text>
            <Text style={[styles.sectionNote, { color: C.muted }]}>
              Set a specific daily reminder for individual habits, in addition to the global times above.
            </Text>
            <View style={[styles.card, { backgroundColor: C.card }]}>
              {habits.map((habit, idx) => (
                <View key={habit.id}>
                  {idx > 0 && divider}
                  <TouchableOpacity style={styles.row} onPress={() => pickHabitTime(habit)}>
                    <View style={[styles.habitIcon, { backgroundColor: habit.color + '22' }]}>
                      <Text style={{ fontSize: 17 }}>{habit.emoji}</Text>
                    </View>
                    <Text style={[styles.habitRowName, { color: C.dark }]} numberOfLines={1}>
                      {habit.name}
                    </Text>
                    <Text style={[styles.timeChip, !habit.notificationTime && { color: C.muted }]}>
                      {habit.notificationTime ? formatTime(habit.notificationTime) : '+ Add'}
                    </Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          </>
        )}

        <Text style={[styles.notifNote, { color: C.muted }]}>
          Notifications work best on physical devices. Simulators may not show them.
        </Text>

        {__DEV__ && (
          <>
            <Text style={[styles.sectionLabel, { color: C.gray }]}>🔧 Developer</Text>
            <View style={[styles.card, { backgroundColor: C.card }]}>
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.rowTitle, { color: C.dark }]}>Simulated date</Text>
                  <Text style={[styles.rowSub, { color: C.gray }]}>{simulatedDate}</Text>
                </View>
                <View style={styles.stepper}>
                  <TouchableOpacity
                    style={[styles.stepBtn, { backgroundColor: C.stepBg }]}
                    onPress={() => setDevOffset(devOffset - 1)}
                  >
                    <Text style={[styles.stepBtnText, { color: C.dark }]}>−</Text>
                  </TouchableOpacity>
                  <Text style={[styles.stepVal, { color: C.dark }]}>
                    {devOffset > 0 ? `+${devOffset}` : devOffset}d
                  </Text>
                  <TouchableOpacity
                    style={[styles.stepBtn, { backgroundColor: C.stepBg }]}
                    onPress={() => setDevOffset(devOffset + 1)}
                  >
                    <Text style={[styles.stepBtnText, { color: C.dark }]}>+</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {divider}

              <TouchableOpacity style={styles.row} onPress={simulate30DaysFull}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.rowTitle, { color: C.dark }]}>Simulate 30 days (100%)</Text>
                  <Text style={[styles.rowSub, { color: C.gray }]}>All habits fully completed every day</Text>
                </View>
                <Text style={{ fontSize: 18 }}>✅</Text>
              </TouchableOpacity>

              {divider}

              <TouchableOpacity style={styles.row} onPress={simulate30DaysMixed}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.rowTitle, { color: C.dark }]}>Simulate 30 days (mixed ~50%)</Text>
                  <Text style={[styles.rowSub, { color: C.gray }]}>Alternating days completed across all habits</Text>
                </View>
                <Text style={{ fontSize: 18 }}>📊</Text>
              </TouchableOpacity>

              {divider}

              <TouchableOpacity style={styles.row} onPress={simulateChallengeComplete}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.rowTitle, { color: C.dark }]}>Simulate full challenge completion</Text>
                  <Text style={[styles.rowSub, { color: C.gray }]}>Fill all challenge days including last</Text>
                </View>
                <Text style={{ fontSize: 18 }}>🏆</Text>
              </TouchableOpacity>

              {divider}

              <TouchableOpacity style={styles.row} onPress={simulateChallengeSetup}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.rowTitle, { color: C.dark }]}>Simulate challenge end</Text>
                  <Text style={[styles.rowSub, { color: C.gray }]}>Fill all days except the last, set date to final day</Text>
                </View>
                <Text style={{ fontSize: 18 }}>🎯</Text>
              </TouchableOpacity>

              {divider}

              <TouchableOpacity style={styles.row} onPress={resetAll}>
                <Text style={[styles.rowTitle, { color: '#FF3B30' }]}>Reset all data</Text>
              </TouchableOpacity>
            </View>

            <Text style={[styles.sectionLabel, { color: C.gray }]}>🤖 AI Testing</Text>
            <View style={[styles.card, { backgroundColor: C.card }]}>
              <View style={[styles.row, { gap: 8 }]}>
                {(['nudge', 'week', 'month'] as const).map(type => (
                  <TouchableOpacity
                    key={type}
                    style={[styles.aiTestBtn, { backgroundColor: COLORS.purple + (aiLoading ? '66' : 'ff') }]}
                    onPress={() => runAiTest(type)}
                    disabled={aiLoading}
                  >
                    <Text style={styles.aiTestBtnText}>
                      {type === 'nudge' ? '🤖 Nudge' : type === 'week' ? '📊 Week' : '📅 Month'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              {aiLoading && (
                <View style={{ padding: 14, paddingTop: 0 }}>
                  <Text style={[styles.rowSub, { color: C.gray }]}>Asking Claude...</Text>
                </View>
              )}
              {aiOutput ? (
                <View style={[styles.aiOutputBox, { borderColor: C.border2 }]}>
                  <Text style={[styles.aiOutputText, { color: C.dark }]}>{aiOutput}</Text>
                  <TouchableOpacity onPress={() => setAiOutput('')}>
                    <Text style={[styles.rowSub, { color: C.gray, marginTop: 8 }]}>Dismiss</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
              {divider}
              <TouchableOpacity style={styles.row} onPress={async () => { await clearCoachingCache(); setAiOutput('Local coaching cache cleared.'); }}>
                <Text style={[styles.rowSub, { color: C.gray }]}>Clear local coaching cache</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        <Text style={[styles.sectionLabel, { color: C.gray }]}>Account</Text>
        <View style={[styles.card, { backgroundColor: C.card }]}>
          <View style={styles.row}>
            <Text style={[styles.rowSub, { color: C.gray }]} numberOfLines={1}>
              {user?.email ?? ''}
            </Text>
          </View>
          {divider}
          <TouchableOpacity
            style={styles.row}
            onPress={() =>
              Alert.alert('Sign out', 'Your habits are saved in the cloud.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Sign out', style: 'destructive', onPress: () => signOut().catch(() => {}) },
              ])
            }
          >
            <Text style={[styles.rowTitle, { color: '#FF3B30' }]}>Sign out</Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.sectionLabel, { color: C.gray }]}>About</Text>
        <View style={[styles.card, { backgroundColor: C.card }]}>
          <View style={styles.row}>
            <Text style={[styles.rowTitle, { color: C.dark }]}>Version</Text>
            <Text style={[styles.rowSub, { color: C.gray }]}>2.0</Text>
          </View>
          {divider}
          <View style={styles.row}>
            <Text style={[styles.rowTitle, { color: C.dark }]}>Built with</Text>
            <Text style={[styles.rowSub, { color: C.gray }]}>Expo SDK 54 · React Native 0.81</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 24, paddingBottom: 48 },
  screenTitle: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5, marginBottom: 24 },
  sectionLabel: {
    fontSize: 12, fontWeight: '700', textTransform: 'uppercase',
    letterSpacing: 0.8, marginBottom: 8, marginTop: 8,
  },
  sectionNote: { fontSize: 12, marginBottom: 8, marginTop: -4, lineHeight: 17 },
  card: {
    borderRadius: 18, overflow: 'hidden',
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 }, elevation: 2, marginBottom: 8,
  },
  row: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 10 },
  divider: { height: 1, marginHorizontal: 14 },
  rowTitle: { fontSize: 15, fontWeight: '600', marginBottom: 1 },
  rowSub: { fontSize: 12 },
  timeChip: { fontSize: 14, fontWeight: '700', color: COLORS.purple, flexShrink: 0 },
  habitIcon: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  habitRowName: { flex: 1, fontSize: 14, fontWeight: '600' },
  notifNote: { fontSize: 11, textAlign: 'center', marginTop: 4, marginBottom: 20, lineHeight: 17 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 0 },
  stepBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  stepBtnText: { fontSize: 18, fontWeight: '400' },
  stepVal: { fontSize: 13, fontWeight: '700', minWidth: 28, textAlign: 'center' },
  aiTestBtn: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
  aiTestBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  aiOutputBox: { margin: 14, marginTop: 0, padding: 14, borderRadius: 12, borderWidth: 1 },
  aiOutputText: { fontSize: 13, lineHeight: 20 },
});
