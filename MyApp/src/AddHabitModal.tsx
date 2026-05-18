import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { todayStr, formatTime } from './utils';
import { useApp } from './AppContext';
import { COLORS, DARK_COLORS, HABIT_COLORS, HABIT_EMOJIS, getVolumeConfig } from './theme';
import { Habit, RootStackParamList } from './types';

type Nav = NativeStackNavigationProp<RootStackParamList, 'AddHabit'>;

const CHALLENGE_OPTIONS = [3, 7, 14, 21, 30];
const NOTIF_TIME_OPTIONS = [
  '06:00', '07:00', '08:00', '09:00', '10:00', '11:00',
  '12:00', '13:00', '15:00', '17:00', '18:00', '19:00', '20:00', '21:00',
];

export function AddHabitModal() {
  const navigation = useNavigation<Nav>();
  const { habits, saveHabits, isDarkMode } = useApp();
  const C = isDarkMode ? DARK_COLORS : COLORS;

  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState(HABIT_EMOJIS[0]);
  const [notifEnabled, setNotifEnabled] = useState(false);
  const [notifTime, setNotifTime] = useState('08:00');
  const [color, setColor] = useState(HABIT_COLORS[0]);
  const [type, setType] = useState<'daily' | 'volume'>('daily');
  const [targetCount, setTargetCount] = useState(3);
  const [isChallenge, setIsChallenge] = useState(false);
  const [challengeDays, setChallengeDays] = useState(7);

  function pickNotifTime() {
    Alert.alert('Reminder time', 'Pick a daily reminder for this habit', [
      ...NOTIF_TIME_OPTIONS.map(t => ({ text: formatTime(t), onPress: () => setNotifTime(t) })),
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  function create() {
    const trimmed = name.trim();
    if (!trimmed) return;

    const habit: Habit = {
      id: Date.now().toString(),
      name: trimmed,
      emoji,
      color,
      type,
      targetCount: type === 'daily' ? 1 : targetCount,
      completions: [],
      createdAt: new Date().toISOString(),
      challengeDays: isChallenge ? challengeDays : null,
      challengeStartDate: isChallenge ? todayStr() : null,
      notificationTime: notifEnabled ? notifTime : null,
    };

    saveHabits([...habits, habit]);
    navigation.goBack();
  }

  const volumeLabel = getVolumeConfig(emoji).unit;
  const capitalLabel = volumeLabel.charAt(0).toUpperCase() + volumeLabel.slice(1);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.header, { backgroundColor: C.card, borderBottomColor: C.border }]}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.cancelBtn}>
            <Text style={[styles.cancelText, { color: C.gray }]}>Cancel</Text>
          </TouchableOpacity>
          <Text style={[styles.title, { color: C.dark }]}>New Habit</Text>
          <View style={{ width: 60 }} />
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
          <Text style={[styles.label, { color: C.gray }]}>Name</Text>
          <TextInput
            style={[styles.input, { backgroundColor: C.card, color: C.dark, borderColor: C.border2 }]}
            value={name}
            onChangeText={setName}
            placeholder="e.g. Drink 8 glasses of water"
            placeholderTextColor={C.muted}
            autoFocus
            returnKeyType="done"
            maxLength={50}
          />

          <Text style={[styles.label, { color: C.gray }]}>Icon</Text>
          <Text style={[styles.sublabel, { color: C.muted }]}>Choose an icon that matches your habit for smart defaults</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.emojiRow}>
            {HABIT_EMOJIS.map(e => (
              <TouchableOpacity
                key={e}
                style={[
                  styles.emojiOption,
                  { backgroundColor: C.card },
                  emoji === e && { borderColor: color, borderWidth: 2.5 },
                ]}
                onPress={() => {
                  setEmoji(e);
                  if (type === 'volume') setTargetCount(getVolumeConfig(e).defaultTarget);
                }}
              >
                <Text style={styles.emojiOptionText}>{e}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={[styles.label, { color: C.gray }]}>Color</Text>
          <View style={styles.colorRow}>
            {HABIT_COLORS.map(c => (
              <TouchableOpacity
                key={c}
                style={[
                  styles.colorDot,
                  { backgroundColor: c },
                  color === c && styles.colorDotSelected,
                ]}
                onPress={() => setColor(c)}
              />
            ))}
          </View>

          <Text style={[styles.label, { color: C.gray }]}>Type</Text>
          <View style={styles.typeRow}>
            <TouchableOpacity
              style={[styles.typeBtn, { backgroundColor: C.card, borderColor: C.border2 }, type === 'daily' && { backgroundColor: color, borderColor: color }]}
              onPress={() => setType('daily')}
            >
              <Text style={[styles.typeBtnText, { color: C.gray }, type === 'daily' && styles.typeBtnTextActive]}>
                Daily
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.typeBtn, { backgroundColor: C.card, borderColor: C.border2 }, type === 'volume' && { backgroundColor: color, borderColor: color }]}
              onPress={() => {
                setType('volume');
                setTargetCount(getVolumeConfig(emoji).defaultTarget);
              }}
            >
              <Text style={[styles.typeBtnText, { color: C.gray }, type === 'volume' && styles.typeBtnTextActive]}>
                Volume
              </Text>
            </TouchableOpacity>
          </View>

          {type === 'volume' && (
            <>
              <Text style={[styles.label, { color: C.gray }]}>{capitalLabel} per day</Text>
              <View style={[styles.stepper, { backgroundColor: C.card }]}>
                <TouchableOpacity
                  style={[styles.stepBtn, { backgroundColor: C.stepBg }]}
                  onPress={() => setTargetCount(v => Math.max(1, v - 1))}
                >
                  <Text style={[styles.stepBtnText, { color: C.dark }]}>−</Text>
                </TouchableOpacity>
                <Text style={[styles.stepValue, { color: C.dark }]}>{targetCount}</Text>
                <TouchableOpacity
                  style={[styles.stepBtn, { backgroundColor: C.stepBg }]}
                  onPress={() => setTargetCount(v => Math.min(20, v + 1))}
                >
                  <Text style={[styles.stepBtnText, { color: C.dark }]}>+</Text>
                </TouchableOpacity>
              </View>
            </>
          )}

          <View style={[styles.challengeRow, { backgroundColor: C.card }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: C.gray, marginTop: 0 }]}>Challenge mode</Text>
              <Text style={[styles.sublabel, { color: C.muted }]}>Commit to a streak goal</Text>
            </View>
            <Switch value={isChallenge} onValueChange={setIsChallenge} trackColor={{ true: color }} thumbColor="#fff" />
          </View>

          {isChallenge && (
            <>
              <Text style={[styles.label, { color: C.gray }]}>Challenge length</Text>
              <View style={styles.challengeOptions}>
                {CHALLENGE_OPTIONS.map(d => (
                  <TouchableOpacity
                    key={d}
                    style={[
                      styles.challengeChip,
                      { borderColor: C.border2, backgroundColor: C.card },
                      challengeDays === d && { backgroundColor: color, borderColor: color },
                    ]}
                    onPress={() => setChallengeDays(d)}
                  >
                    <Text style={[styles.challengeChipText, { color: C.gray }, challengeDays === d && styles.challengeChipTextActive]}>
                      {d}d
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          <View style={[styles.challengeRow, { backgroundColor: C.card }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: C.gray, marginTop: 0 }]}>Reminder</Text>
              <Text style={[styles.sublabel, { color: C.muted }]}>Daily notification for this habit</Text>
            </View>
            <Switch value={notifEnabled} onValueChange={setNotifEnabled} trackColor={{ true: color }} thumbColor="#fff" />
          </View>

          {notifEnabled && (
            <TouchableOpacity style={[styles.timePicker, { backgroundColor: C.card, borderColor: C.border2 }]} onPress={pickNotifTime}>
              <Text style={[styles.timePickerLabel, { color: C.dark }]}>Remind me at</Text>
              <Text style={[styles.timePickerValue, { color }]}>{formatTime(notifTime)}</Text>
            </TouchableOpacity>
          )}
        </ScrollView>

        <View style={[styles.footer, { backgroundColor: C.bg }]}>
          <TouchableOpacity
            style={[styles.createBtn, { backgroundColor: color }, !name.trim() && styles.createBtnDisabled]}
            onPress={create}
            disabled={!name.trim()}
          >
            <Text style={styles.createBtnText}>
              {isChallenge ? `Start ${challengeDays}-Day Challenge` : 'Create Habit'}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1,
  },
  cancelBtn: { width: 60 },
  cancelText: { fontSize: 16 },
  title: { fontSize: 17, fontWeight: '700' },
  scroll: { flex: 1 },
  scrollContent: { padding: 24, paddingBottom: 40 },
  label: {
    fontSize: 13, fontWeight: '700', textTransform: 'uppercase',
    letterSpacing: 0.8, marginTop: 20, marginBottom: 10,
  },
  sublabel: { fontSize: 13, marginTop: -6, marginBottom: 8 },
  input: { borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14, fontSize: 16, borderWidth: 1.5 },
  emojiRow: { marginHorizontal: -24 },
  emojiOption: {
    width: 52, height: 52, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center',
    marginHorizontal: 4, borderWidth: 2, borderColor: 'transparent',
  },
  emojiOptionText: { fontSize: 26 },
  colorRow: { flexDirection: 'row', gap: 12 },
  colorDot: { width: 36, height: 36, borderRadius: 18 },
  colorDotSelected: {
    borderWidth: 3, borderColor: '#fff',
    shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 }, elevation: 4,
  },
  typeRow: { flexDirection: 'row', gap: 10 },
  typeBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center', borderWidth: 1.5 },
  typeBtnText: { fontSize: 15, fontWeight: '600' },
  typeBtnTextActive: { color: '#fff' },
  stepper: {
    flexDirection: 'row', alignItems: 'center', gap: 16,
    borderRadius: 14, padding: 8, alignSelf: 'flex-start',
  },
  stepBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  stepBtnText: { fontSize: 22, fontWeight: '300' },
  stepValue: { fontSize: 22, fontWeight: '700', minWidth: 30, textAlign: 'center' },
  challengeRow: { flexDirection: 'row', alignItems: 'center', marginTop: 20, borderRadius: 14, padding: 14 },
  challengeOptions: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  challengeChip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, borderWidth: 2 },
  challengeChipText: { fontSize: 14, fontWeight: '700' },
  challengeChipTextActive: { color: '#fff' },
  timePicker: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    borderRadius: 14, padding: 14, marginTop: -8, borderWidth: 1,
  },
  timePickerLabel: { fontSize: 15, fontWeight: '600' },
  timePickerValue: { fontSize: 16, fontWeight: '800' },
  footer: { padding: 20, paddingBottom: Platform.OS === 'ios' ? 8 : 20 },
  createBtn: { borderRadius: 16, paddingVertical: 16, alignItems: 'center' },
  createBtnDisabled: { opacity: 0.5 },
  createBtnText: { color: '#fff', fontSize: 17, fontWeight: '800' },
});
