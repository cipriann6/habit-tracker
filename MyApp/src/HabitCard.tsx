import React, { useRef } from 'react';
import {
  Animated,
  TouchableOpacity,
  View,
  Text,
  StyleSheet,
  Alert,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Habit } from './types';
import { getCompletionCount, isHabitDoneToday, streakCount, todayStr } from './utils';
import { playChime } from './audio';
import { getVolumeConfig, COLORS, DARK_COLORS } from './theme';
import { useApp } from './AppContext';

interface Props {
  habit: Habit;
  onComplete: (habit: Habit, newCount: number) => void;
  onDelete: (habit: Habit) => void;
}

export function HabitCard({ habit, onComplete, onDelete }: Props) {
  const { isDarkMode } = useApp();
  const C = isDarkMode ? DARK_COLORS : COLORS;

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const plusY = useRef(new Animated.Value(0)).current;
  const plusOpacity = useRef(new Animated.Value(0)).current;

  const today = todayStr();
  const count = getCompletionCount(habit, today);
  const done = isHabitDoneToday(habit);
  const streak = streakCount(habit);

  function animateTap() {
    scaleAnim.setValue(1);
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.94, duration: 70, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, tension: 120, friction: 5, useNativeDriver: true }),
    ]).start();

    plusY.setValue(0);
    plusOpacity.setValue(1);
    Animated.parallel([
      Animated.timing(plusY, { toValue: -40, duration: 700, useNativeDriver: true }),
      Animated.timing(plusOpacity, { toValue: 0, duration: 700, useNativeDriver: true }),
    ]).start();
  }

  async function handlePress() {
    if (habit.type === 'daily') {
      if (!done) {
        animateTap();
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        await playChime();
        onComplete(habit, 1);
      } else {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onComplete(habit, 0);
      }
    } else {
      if (done) {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onComplete(habit, 0);
      } else {
        const newCount = count + 1;
        animateTap();
        if (newCount >= habit.targetCount) {
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          await playChime(1.0);
        } else {
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          await playChime(0.3);
        }
        onComplete(habit, newCount);
      }
    }
  }

  function handleLongPress() {
    Alert.alert('Delete habit', `Remove "${habit.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => onDelete(habit) },
    ]);
  }

  const unit = getVolumeConfig(habit.emoji).unit;

  return (
    <Animated.View style={[styles.wrapper, { transform: [{ scale: scaleAnim }] }]}>
      <TouchableOpacity
        style={[styles.card, { backgroundColor: C.card }, done && { backgroundColor: habit.color + '18' }]}
        onPress={handlePress}
        onLongPress={handleLongPress}
        activeOpacity={0.85}
        delayLongPress={600}
      >
        <View style={[styles.emojiCircle, { backgroundColor: habit.color + '22' }]}>
          <Text style={styles.emoji}>{habit.emoji}</Text>
        </View>

        <View style={styles.content}>
          <Text style={[styles.name, { color: C.dark }, done && { color: habit.color }]} numberOfLines={1}>
            {habit.name}
          </Text>

          {habit.type === 'volume' ? (
            <View style={styles.dots}>
              {Array.from({ length: Math.min(habit.targetCount, 8) }).map((_, i) => (
                <View
                  key={i}
                  style={[
                    styles.dot,
                    { borderColor: habit.color },
                    i < count && { backgroundColor: habit.color },
                  ]}
                />
              ))}
              <Text style={[styles.countLabel, { color: habit.color }]}>
                {count}/{habit.targetCount} {unit}
              </Text>
            </View>
          ) : streak > 0 ? (
            <Text style={[styles.streakText, { color: C.gray }]}>🔥 {streak} day streak</Text>
          ) : null}
        </View>

        <View style={[styles.checkCircle, { borderColor: habit.color }, done && { backgroundColor: habit.color }]}>
          {done && <Text style={styles.checkMark}>✓</Text>}
        </View>
      </TouchableOpacity>

      <Animated.Text
        style={[
          styles.plusOne,
          { color: habit.color, transform: [{ translateY: plusY }], opacity: plusOpacity },
        ]}
      >
        +1
      </Animated.Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 10 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    padding: 14,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  emojiCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    flexShrink: 0,
  },
  emoji: { fontSize: 24 },
  content: { flex: 1 },
  name: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
  streakText: { fontSize: 12, fontWeight: '500' },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  dot: { width: 11, height: 11, borderRadius: 6, borderWidth: 2 },
  countLabel: { fontSize: 11, fontWeight: '700', marginLeft: 4 },
  checkCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
    flexShrink: 0,
  },
  checkMark: { color: '#fff', fontSize: 16, fontWeight: '800' },
  plusOne: { position: 'absolute', right: 50, top: 8, fontSize: 18, fontWeight: '800' },
});
