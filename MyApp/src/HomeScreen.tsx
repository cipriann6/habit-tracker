import React, { useState, useEffect } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useApp } from './AppContext';
import { HabitCard } from './HabitCard';
import { CelebrationOverlay } from './CelebrationOverlay';
import {
  todayStr,
  isHabitDoneOnDate,
  getChallengeStatus,
  updateCompletion,
} from './utils';
import { COLORS, DARK_COLORS } from './theme';
import { playCelebration } from './audio';
import { Habit, RootStackParamList } from './types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const CHALLENGE_CELEBRATIONS: Record<number, { emoji: string; message: string }> = {
  3:  { emoji: '🌱', message: "You did it!\nCongrats on your\n3-Day Challenge!" },
  7:  { emoji: '⚡', message: "One full week!\nCongrats on your\n7-Day Challenge!" },
  14: { emoji: '🔥', message: "Two weeks strong!\nCongrats on your\n14-Day Challenge!" },
  21: { emoji: '💎', message: "New habit formed!\nCongrats on your\n21-Day Challenge!" },
  30: { emoji: '🏆', message: "Legendary!\nCongrats on your\n30-Day Challenge!" },
};

interface CelebrationState {
  emoji: string;
  message: string;
  color: string;
}

export function HomeScreen() {
  const navigation = useNavigation<Nav>();
  const { habits, saveHabits, isDarkMode } = useApp();
  const C = isDarkMode ? DARK_COLORS : COLORS;
  const [celebration, setCelebration] = useState<CelebrationState | null>(null);
  const [allDoneCelebrated, setAllDoneCelebrated] = useState(false);

  const today = todayStr();
  const doneToday = habits.filter(h => isHabitDoneOnDate(h, today)).length;
  const progress = habits.length > 0 ? doneToday / habits.length : 0;

  useEffect(() => {
    setAllDoneCelebrated(false);
  }, [today]);

  const activeChallengeHabit = habits.find(h => {
    const s = getChallengeStatus(h);
    return s && !s.isComplete && !s.isExpired;
  });
  const challengeStatus = activeChallengeHabit ? getChallengeStatus(activeChallengeHabit) : null;

  function handleComplete(habit: Habit, newCount: number) {
    const updatedHabit: Habit = {
      ...habit,
      completions: updateCompletion(habit.completions, today, newCount),
    };
    const updatedHabits = habits.map(h => (h.id === habit.id ? updatedHabit : h));
    saveHabits(updatedHabits);

    const justCompleted = newCount >= habit.targetCount;
    if (!justCompleted) return;

    const cs = getChallengeStatus(updatedHabit);
    if (cs?.isComplete) {
      playCelebration();
      const days = habit.challengeDays ?? 0;
      const msg = CHALLENGE_CELEBRATIONS[days] ?? {
        emoji: '🏆',
        message: `Congrats on your\n${days}-Day Challenge!`,
      };
      setCelebration({ ...msg, color: habit.color });
      return;
    }

    const allDone = updatedHabits.every(h => isHabitDoneOnDate(h, today));
    if (allDone && !allDoneCelebrated) {
      setAllDoneCelebrated(true);
      playCelebration();
      setCelebration({
        emoji: '🎉',
        message: 'All habits complete!',
        color: COLORS.purple,
      });
    }
  }

  function handleDelete(habit: Habit) {
    saveHabits(habits.filter(h => h.id !== habit.id));
  }

  const dateLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  })();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={[styles.greeting, { color: C.dark }]}>{greeting} 👋</Text>
          <Text style={[styles.date, { color: C.gray }]}>{dateLabel}</Text>
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => navigation.navigate('AddHabit')}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={styles.addBtnText}>+</Text>
        </TouchableOpacity>
      </View>

      {activeChallengeHabit && challengeStatus && (
        <View style={[styles.challengeBanner, { borderColor: activeChallengeHabit.color + '44', backgroundColor: C.card }]}>
          <View style={styles.challengeLeft}>
            <Text style={styles.challengeEmoji}>{activeChallengeHabit.emoji}</Text>
            <View>
              <Text style={[styles.challengeTitle, { color: C.dark }]}>
                {activeChallengeHabit.challengeDays}-Day Challenge
              </Text>
              <Text style={[styles.challengeSub, { color: activeChallengeHabit.color }]}>
                Day {challengeStatus.day} of {challengeStatus.total} · {challengeStatus.completedDays} done
              </Text>
            </View>
          </View>
          <View style={styles.challengeBarWrap}>
            <View style={[styles.challengeBarBg, { backgroundColor: C.border }]}>
              <View
                style={[
                  styles.challengeBarFill,
                  {
                    width: `${(challengeStatus.completedDays / challengeStatus.total) * 100}%`,
                    backgroundColor: activeChallengeHabit.color,
                  },
                ]}
              />
            </View>
          </View>
        </View>
      )}

      <View style={[styles.card, { backgroundColor: C.card }]}>
        <View style={styles.progressRow}>
          <Text style={[styles.progressLabel, { color: C.gray }]}>
            {habits.length === 0
              ? 'No habits yet'
              : doneToday === habits.length
              ? '🎉 All done today!'
              : `${doneToday} of ${habits.length} complete`}
          </Text>
          <Text style={styles.progressPct}>{Math.round(progress * 100)}%</Text>
        </View>
        <View style={[styles.bar, { backgroundColor: C.lightPurple }]}>
          <View style={[styles.barFill, { width: `${progress * 100}%` as any }]} />
        </View>
      </View>

      <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
        {habits.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>🌱</Text>
            <Text style={[styles.emptyTitle, { color: C.dark }]}>Start your first habit</Text>
            <Text style={[styles.emptyBody, { color: C.gray }]}>
              Build momentum with a simple daily habit, or challenge yourself to a 3-day streak.
            </Text>
            <TouchableOpacity
              style={styles.emptyBtn}
              onPress={() => navigation.navigate('AddHabit')}
            >
              <Text style={styles.emptyBtnText}>+ Add your first habit</Text>
            </TouchableOpacity>
          </View>
        ) : (
          habits.map(habit => (
            <HabitCard
              key={habit.id}
              habit={habit}
              onComplete={handleComplete}
              onDelete={handleDelete}
            />
          ))
        )}

        {habits.length > 0 && (
          <Text style={[styles.hint, { color: C.muted }]}>Long press a habit to delete it</Text>
        )}
      </ScrollView>

      <CelebrationOverlay
        visible={!!celebration}
        emoji={celebration?.emoji ?? '🎉'}
        message={celebration?.message ?? ''}
        color={celebration?.color ?? COLORS.purple}
        onDismiss={() => setCelebration(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 8,
  },
  greeting: { fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  date: { fontSize: 13, marginTop: 2 },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.purple,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.purple,
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  addBtnText: { color: '#fff', fontSize: 26, fontWeight: '300', lineHeight: 30 },
  challengeBanner: {
    marginHorizontal: 24,
    marginBottom: 8,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1.5,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  challengeLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  challengeEmoji: { fontSize: 22 },
  challengeTitle: { fontSize: 14, fontWeight: '700' },
  challengeSub: { fontSize: 12, fontWeight: '600', marginTop: 1 },
  challengeBarWrap: {},
  challengeBarBg: { height: 6, borderRadius: 3, overflow: 'hidden' },
  challengeBarFill: { height: '100%', borderRadius: 3 },
  card: {
    marginHorizontal: 24,
    marginBottom: 12,
    borderRadius: 18,
    padding: 18,
    shadowColor: COLORS.purple,
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  progressLabel: { fontSize: 14, fontWeight: '600' },
  progressPct: { fontSize: 14, fontWeight: '800', color: COLORS.purple },
  bar: { height: 10, borderRadius: 5, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: COLORS.purple, borderRadius: 5 },
  list: { flex: 1, paddingHorizontal: 24 },
  listContent: { paddingBottom: 40 },
  emptyState: { alignItems: 'center', paddingTop: 40, paddingHorizontal: 24 },
  emptyEmoji: { fontSize: 64, marginBottom: 16 },
  emptyTitle: { fontSize: 22, fontWeight: '800', marginBottom: 10 },
  emptyBody: { fontSize: 15, textAlign: 'center', lineHeight: 22, marginBottom: 28 },
  emptyBtn: {
    backgroundColor: COLORS.purple,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 28,
  },
  emptyBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  hint: { textAlign: 'center', fontSize: 12, marginTop: 8 },
});
