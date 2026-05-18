import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from './AppContext';
import { getWeeklyStats, streakCount, todayStr, totalCompletionCount } from './utils';
import { COLORS, DARK_COLORS, getVolumeConfig } from './theme';

export function StatsScreen() {
  const { habits, isDarkMode } = useApp();
  const C = isDarkMode ? DARK_COLORS : COLORS;
  const weekDays = getWeeklyStats(habits);
  const today = todayStr();

  const allTimeCount = totalCompletionCount(habits);
  const thisWeekCount = weekDays.reduce((sum, d) => sum + d.done, 0);

  const sortedByStreak = [...habits]
    .map(h => ({ habit: h, streak: streakCount(h) }))
    .sort((a, b) => b.streak - a.streak);

  const bestStreak = sortedByStreak[0]?.streak ?? 0;

  const volumeHabits = habits
    .filter(h => h.type === 'volume')
    .map(h => ({
      habit: h,
      total: h.completions.reduce((s, c) => s + c.count, 0),
      config: getVolumeConfig(h.emoji),
    }))
    .filter(({ total }) => total > 0)
    .sort((a, b) => b.total - a.total);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.screenTitle, { color: C.dark }]}>Your Progress</Text>

        <View style={styles.summaryRow}>
          <View style={[styles.summaryCard, { backgroundColor: COLORS.purple + '18' }]}>
            <Text style={[styles.summaryNum, { color: COLORS.purple }]} numberOfLines={1}>
              {thisWeekCount}
            </Text>
            <Text style={[styles.summaryLabel, { color: C.gray }]} numberOfLines={1}>This week</Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: '#FF9F4318' }]}>
            <Text style={[styles.summaryNum, { color: '#FF9F43' }]} numberOfLines={1}>
              🔥 {bestStreak}
            </Text>
            <Text style={[styles.summaryLabel, { color: C.gray }]} numberOfLines={1}>Best streak</Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: '#43D9AD18' }]}>
            <Text style={[styles.summaryNum, { color: '#43D9AD' }]} numberOfLines={1}>
              {allTimeCount}
            </Text>
            <Text style={[styles.summaryLabel, { color: C.gray }]} numberOfLines={1}>All-time</Text>
          </View>
        </View>

        <View style={[styles.section, { backgroundColor: C.card }]}>
          <Text style={[styles.sectionTitle, { color: C.dark }]}>Last 7 Days</Text>
          <View style={styles.chartArea}>
            <View style={styles.bars}>
              {weekDays.map(d => {
                const isToday = d.date === today;
                const barH = Math.max(d.pct * 100, d.pct > 0 ? 6 : 0);
                return (
                  <View key={d.date} style={styles.barCol}>
                    <View style={[styles.barTrack, { backgroundColor: C.border }]}>
                      <View
                        style={[
                          styles.barFill,
                          {
                            height: `${barH}%` as any,
                            backgroundColor: isToday ? COLORS.purple : COLORS.purple + '60',
                          },
                        ]}
                      />
                    </View>
                    <Text style={[styles.barLabel, { color: C.gray }, isToday && { color: COLORS.purple, fontWeight: '800' }]}>
                      {d.label}
                    </Text>
                    {d.done > 0 && <Text style={[styles.barCount, { color: C.gray }]}>{d.done}</Text>}
                  </View>
                );
              })}
            </View>
            {habits.length > 0 && (
              <Text style={[styles.chartNote, { color: C.muted }]}>
                Bar height = % of habits completed that day
              </Text>
            )}
          </View>
        </View>

        {habits.length > 0 && (
          <View style={[styles.section, { backgroundColor: C.card }]}>
            <Text style={[styles.sectionTitle, { color: C.dark }]}>Habit Streaks</Text>
            {sortedByStreak.map(({ habit, streak }, idx) => (
              <View
                key={habit.id}
                style={[
                  styles.habitRow,
                  { borderBottomColor: C.rowDivider },
                  idx === sortedByStreak.length - 1 && { borderBottomWidth: 0 },
                ]}
              >
                <View style={[styles.habitEmoji, { backgroundColor: habit.color + '22' }]}>
                  <Text style={{ fontSize: 18 }}>{habit.emoji}</Text>
                </View>
                <Text style={[styles.habitName, { color: C.dark }]} numberOfLines={1}>
                  {habit.name}
                </Text>
                <Text
                  style={[styles.habitStreak, { color: C.gray }, streak > 0 && { color: '#FF9F43' }]}
                  numberOfLines={1}
                >
                  {streak > 0 ? `🔥 ${streak}d` : '—'}
                </Text>
              </View>
            ))}
          </View>
        )}

        {volumeHabits.length > 0 && (
          <View style={[styles.section, { backgroundColor: C.card }]}>
            <Text style={[styles.sectionTitle, { color: C.dark }]}>All-Time Totals</Text>
            {volumeHabits.map(({ habit, total, config }, idx) => (
              <View
                key={habit.id}
                style={[
                  styles.habitRow,
                  { borderBottomColor: C.rowDivider },
                  idx === volumeHabits.length - 1 && { borderBottomWidth: 0 },
                ]}
              >
                <View style={[styles.habitEmoji, { backgroundColor: habit.color + '22' }]}>
                  <Text style={{ fontSize: 18 }}>{habit.emoji}</Text>
                </View>
                <Text style={[styles.habitName, { color: C.dark }]} numberOfLines={1}>
                  {habit.name}
                </Text>
                <Text style={[styles.habitStreak, { color: habit.color }]} numberOfLines={1}>
                  {total} {config.unit}
                </Text>
              </View>
            ))}
          </View>
        )}

        {habits.length === 0 && (
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>📊</Text>
            <Text style={[styles.emptyText, { color: C.gray }]}>Add habits to see your progress here.</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 24, paddingBottom: 40 },
  screenTitle: { fontSize: 28, fontWeight: '800', marginBottom: 20, letterSpacing: -0.5 },
  summaryRow: { flexDirection: 'row', gap: 8, marginBottom: 24 },
  summaryCard: { flex: 1, borderRadius: 16, padding: 12, alignItems: 'center', overflow: 'hidden' },
  summaryNum: { fontSize: 20, fontWeight: '800', marginBottom: 4 },
  summaryLabel: { fontSize: 10, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.4 },
  section: {
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  sectionTitle: { fontSize: 15, fontWeight: '700', marginBottom: 16 },
  chartArea: { height: 140 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', height: 110, gap: 5, marginBottom: 4 },
  barCol: { flex: 1, alignItems: 'center', height: '100%', justifyContent: 'flex-end' },
  barTrack: {
    flex: 1,
    width: '100%',
    justifyContent: 'flex-end',
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 4,
  },
  barFill: { width: '100%', borderRadius: 6 },
  barLabel: { fontSize: 11, fontWeight: '500' },
  barCount: { fontSize: 9, marginTop: 1 },
  chartNote: { fontSize: 10, textAlign: 'center', marginTop: 6 },
  habitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  habitEmoji: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: 'center', justifyContent: 'center',
    marginRight: 10, flexShrink: 0,
  },
  habitName: { flex: 1, fontSize: 15, fontWeight: '600' },
  habitStreak: { fontSize: 13, fontWeight: '700', flexShrink: 0, marginLeft: 6 },
  empty: { alignItems: 'center', paddingTop: 40 },
  emptyEmoji: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 15, textAlign: 'center' },
});
