import React, { useMemo } from 'react';
import { SectionList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from './AppContext';
import { getAllActivityDates, formatDateLabel, getCompletionCount, isHabitDoneOnDate } from './utils';
import { COLORS, DARK_COLORS } from './theme';
import { Habit } from './types';

interface LogItem {
  habit: Habit;
  count: number;
  done: boolean;
}

interface Section {
  title: string;
  data: LogItem[];
}

export function LogScreen() {
  const { habits, isDarkMode } = useApp();
  const C = isDarkMode ? DARK_COLORS : COLORS;

  const sections: Section[] = useMemo(() => {
    const dates = getAllActivityDates(habits);
    return dates
      .map(date => {
        const data: LogItem[] = habits
          .map(habit => ({
            habit,
            count: getCompletionCount(habit, date),
            done: isHabitDoneOnDate(habit, date),
          }))
          .filter(item => item.count > 0);
        return { title: formatDateLabel(date), data };
      })
      .filter(s => s.data.length > 0);
  }, [habits]);

  if (habits.length === 0 || sections.length === 0) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]} edges={['top']}>
        <Text style={[styles.screenTitle, { color: C.dark }]}>History</Text>
        <View style={styles.empty}>
          <Text style={styles.emptyEmoji}>📋</Text>
          <Text style={[styles.emptyText, { color: C.gray }]}>No activity yet. Start completing habits!</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]} edges={['top']}>
      <SectionList
        sections={sections}
        keyExtractor={(item, index) => `${item.habit.id}-${index}`}
        ListHeaderComponent={<Text style={[styles.screenTitle, { color: C.dark }]}>History</Text>}
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionHeaderText, { color: C.gray }]}>{section.title}</Text>
          </View>
        )}
        renderItem={({ item }) => (
          <View style={[styles.logRow, { backgroundColor: C.card }]}>
            <View style={[styles.logEmoji, { backgroundColor: item.habit.color + '22' }]}>
              <Text style={{ fontSize: 17 }}>{item.habit.emoji}</Text>
            </View>
            <Text style={[styles.logName, { color: C.dark }]} numberOfLines={1}>
              {item.habit.name}
            </Text>
            {item.habit.type === 'volume' ? (
              <Text
                style={[styles.logBadge, { color: item.done ? item.habit.color : C.gray }]}
                numberOfLines={1}
              >
                {item.count}/{item.habit.targetCount}{item.done ? ' ✓' : ''}
              </Text>
            ) : (
              <View
                style={[
                  styles.logCheck,
                  {
                    backgroundColor: item.done ? item.habit.color : 'transparent',
                    borderColor: item.habit.color,
                  },
                ]}
              >
                {item.done && <Text style={styles.logCheckMark}>✓</Text>}
              </View>
            )}
          </View>
        )}
        contentContainerStyle={styles.content}
        stickySectionHeadersEnabled={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  screenTitle: {
    fontSize: 28, fontWeight: '800', letterSpacing: -0.5,
    paddingHorizontal: 24, paddingTop: 12, paddingBottom: 8,
  },
  content: { paddingHorizontal: 24, paddingBottom: 40 },
  sectionHeader: { paddingVertical: 10 },
  sectionHeaderText: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    padding: 12,
    marginBottom: 6,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  logEmoji: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: 'center', justifyContent: 'center',
    marginRight: 10, flexShrink: 0,
  },
  logName: { flex: 1, fontSize: 15, fontWeight: '600', flexShrink: 1 },
  logBadge: { fontSize: 12, fontWeight: '700', marginLeft: 8, flexShrink: 0 },
  logCheck: {
    width: 26, height: 26, borderRadius: 13, borderWidth: 2,
    alignItems: 'center', justifyContent: 'center', marginLeft: 8, flexShrink: 0,
  },
  logCheckMark: { color: '#fff', fontSize: 13, fontWeight: '800' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyEmoji: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 15, textAlign: 'center', paddingHorizontal: 40 },
});
