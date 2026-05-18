import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useApp } from './AppContext';
import { COLORS, DARK_COLORS, HABIT_COLORS } from './theme';
import { RootStackParamList, Habit } from './types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

interface PresetHabit {
  name: string;
  emoji: string;
  color: string;
  type: 'daily' | 'volume';
  targetCount: number;
}

const PRESETS: PresetHabit[] = [
  { name: 'Drink water', emoji: '💧', color: HABIT_COLORS[4], type: 'volume', targetCount: 8 },
  { name: 'Go for a run', emoji: '🏃', color: HABIT_COLORS[2], type: 'volume', targetCount: 5 },
  { name: 'Read', emoji: '📚', color: HABIT_COLORS[0], type: 'volume', targetCount: 10 },
  { name: 'Meditate', emoji: '🧘', color: HABIT_COLORS[1], type: 'volume', targetCount: 10 },
  { name: 'Morning coffee', emoji: '☕', color: HABIT_COLORS[3], type: 'daily', targetCount: 1 },
  { name: 'Exercise', emoji: '💪', color: HABIT_COLORS[0], type: 'daily', targetCount: 1 },
  { name: 'Journal', emoji: '✍️', color: HABIT_COLORS[1], type: 'daily', targetCount: 1 },
  { name: 'Eat healthy', emoji: '🍎', color: HABIT_COLORS[2], type: 'daily', targetCount: 1 },
  { name: 'Sleep 8 hours', emoji: '🌙', color: HABIT_COLORS[4], type: 'daily', targetCount: 1 },
  { name: 'Cycle', emoji: '🚴', color: HABIT_COLORS[3], type: 'volume', targetCount: 10 },
  { name: 'Practice music', emoji: '🎵', color: HABIT_COLORS[0], type: 'volume', targetCount: 10 },
  { name: 'Walk', emoji: '🚶', color: HABIT_COLORS[2], type: 'volume', targetCount: 5 },
];

export function HabitPickerScreen() {
  const navigation = useNavigation<Nav>();
  const { habits, saveHabits, isDarkMode } = useApp();
  const C = isDarkMode ? DARK_COLORS : COLORS;
  const [selected, setSelected] = useState<Set<number>>(new Set());

  function toggle(idx: number) {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  }

  function start() {
    if (selected.size === 0) {
      navigation.replace('Main');
      return;
    }

    const now = new Date().toISOString();
    const newHabits: Habit[] = Array.from(selected).map(idx => {
      const p = PRESETS[idx];
      return {
        id: `${Date.now()}_${idx}`,
        name: p.name,
        emoji: p.emoji,
        color: p.color,
        type: p.type,
        targetCount: p.targetCount,
        completions: [],
        createdAt: now,
        challengeDays: null,
        challengeStartDate: null,
        notificationTime: null,
      };
    });

    saveHabits([...habits, ...newHabits]);
    navigation.replace('Main');
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: C.dark }]}>Pick your habits</Text>
        <Text style={[styles.subtitle, { color: C.gray }]}>
          Choose a few to start with. You can always add more later.
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.grid}>
        {PRESETS.map((preset, idx) => {
          const isSelected = selected.has(idx);
          return (
            <TouchableOpacity
              key={idx}
              style={[
                styles.card,
                { backgroundColor: C.card },
                isSelected && { borderColor: preset.color, borderWidth: 2.5, backgroundColor: preset.color + '10' },
              ]}
              onPress={() => toggle(idx)}
              activeOpacity={0.8}
            >
              {isSelected && (
                <View style={[styles.checkBadge, { backgroundColor: preset.color }]}>
                  <Text style={styles.checkText}>✓</Text>
                </View>
              )}
              <Text style={styles.cardEmoji}>{preset.emoji}</Text>
              <Text style={[styles.cardName, { color: C.dark }]} numberOfLines={2}>{preset.name}</Text>
              <Text style={[styles.cardType, { color: preset.color }]}>
                {preset.type === 'volume' ? `${preset.targetCount}×` : 'Daily'}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={[styles.footer, { backgroundColor: C.bg }]}>
        <TouchableOpacity style={styles.skipBtn} onPress={() => navigation.replace('Main')}>
          <Text style={[styles.skipText, { color: C.gray }]}>Skip for now</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.startBtn, selected.size === 0 && styles.startBtnDisabled]}
          onPress={start}
          disabled={selected.size === 0}
        >
          <Text style={styles.startBtnText}>
            {selected.size === 0
              ? 'Start fresh'
              : `Start with ${selected.size} habit${selected.size > 1 ? 's' : ''}`}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 16 },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5, marginBottom: 6 },
  subtitle: { fontSize: 15, lineHeight: 22 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, gap: 12, paddingBottom: 24 },
  card: {
    width: '30%', borderRadius: 18, padding: 14, alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 }, elevation: 2,
    borderWidth: 2, borderColor: 'transparent', position: 'relative',
  },
  checkBadge: { position: 'absolute', top: 8, right: 8, width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  checkText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  cardEmoji: { fontSize: 30, marginBottom: 6 },
  cardName: { fontSize: 12, fontWeight: '700', textAlign: 'center', marginBottom: 4 },
  cardType: { fontSize: 11, fontWeight: '600' },
  footer: { padding: 20, paddingBottom: 24, gap: 10 },
  skipBtn: { alignItems: 'center', paddingVertical: 8 },
  skipText: { fontSize: 15, fontWeight: '600' },
  startBtn: {
    backgroundColor: COLORS.purple, borderRadius: 16, paddingVertical: 16, alignItems: 'center',
    shadowColor: COLORS.purple, shadowOpacity: 0.3, shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 }, elevation: 4,
  },
  startBtnDisabled: { opacity: 0.5 },
  startBtnText: { color: '#fff', fontSize: 17, fontWeight: '800' },
});
