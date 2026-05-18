import React, { useRef, useState } from 'react';
import { Dimensions, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useApp } from './AppContext';
import { COLORS, DARK_COLORS } from './theme';
import { RootStackParamList } from './types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const { width } = Dimensions.get('window');

const SLIDES = [
  { emoji: '🌱', title: 'Build better habits', body: 'Create daily habits or volume goals — from drinking water to working out. One tap per day, or hit a target count. You decide.', accent: COLORS.teal },
  { emoji: '🎉', title: 'Every check-in counts', body: 'Feel the haptic buzz and hear the chime every time you complete a habit. Your streak grows automatically — no manual logging needed.', accent: COLORS.pink },
  { emoji: '🏆', title: 'Take on a challenge', body: 'Commit to a 3, 7, 14, or 21-day challenge for any habit. Complete every day and unlock a big celebration at the finish line.', accent: COLORS.orange },
  { emoji: '🔔', title: 'Never miss a day', body: "Set custom reminders per habit — right when you need them. Track your consistency on the Stats screen and review history in the Log.", accent: COLORS.purple },
];

export function OnboardingScreen() {
  const navigation = useNavigation<Nav>();
  const { markOnboardingDone, isDarkMode } = useApp();
  const C = isDarkMode ? DARK_COLORS : COLORS;
  const scrollRef = useRef<ScrollView>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  function goTo(index: number) {
    scrollRef.current?.scrollTo({ x: index * width, animated: true });
    setCurrentIndex(index);
  }

  function next() {
    if (currentIndex < SLIDES.length - 1) {
      goTo(currentIndex + 1);
    } else {
      markOnboardingDone();
      navigation.replace('HabitPicker');
    }
  }

  function skip() {
    markOnboardingDone();
    navigation.replace('Main');
  }

  const slide = SLIDES[currentIndex];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <View style={styles.topBar}>
        {currentIndex < SLIDES.length - 1 ? (
          <TouchableOpacity onPress={skip} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
            <Text style={[styles.skipText, { color: C.gray }]}>Skip</Text>
          </TouchableOpacity>
        ) : (
          <View />
        )}
        <Text style={[styles.stepText, { color: C.gray }]}>{currentIndex + 1} / {SLIDES.length}</Text>
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onMomentumScrollEnd={e => {
          const idx = Math.round(e.nativeEvent.contentOffset.x / width);
          setCurrentIndex(idx);
        }}
        style={{ flex: 1 }}
      >
        {SLIDES.map((s, i) => (
          <View key={i} style={styles.slide}>
            <View style={[styles.emojiCircle, { backgroundColor: s.accent + '20' }]}>
              <Text style={styles.slideEmoji}>{s.emoji}</Text>
            </View>
            <Text style={[styles.slideTitle, { color: s.accent }]}>{s.title}</Text>
            <Text style={[styles.slideBody, { color: C.gray }]}>{s.body}</Text>
          </View>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <TouchableOpacity key={i} onPress={() => goTo(i)}>
              <View style={[styles.dot, i === currentIndex && [styles.dotActive, { backgroundColor: slide.accent }]]} />
            </TouchableOpacity>
          ))}
        </View>
        <TouchableOpacity style={[styles.nextBtn, { backgroundColor: slide.accent }]} onPress={next} activeOpacity={0.85}>
          <Text style={styles.nextBtnText}>
            {currentIndex === SLIDES.length - 1 ? "Let's go! 🚀" : 'Next'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 24, paddingTop: 8, paddingBottom: 4,
  },
  skipText: { fontSize: 15, fontWeight: '600' },
  stepText: { fontSize: 13, fontWeight: '500' },
  slide: { width, flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40, paddingBottom: 24 },
  emojiCircle: { width: 130, height: 130, borderRadius: 65, alignItems: 'center', justifyContent: 'center', marginBottom: 32 },
  slideEmoji: { fontSize: 64 },
  slideTitle: { fontSize: 28, fontWeight: '800', textAlign: 'center', marginBottom: 16, letterSpacing: -0.5 },
  slideBody: { fontSize: 16, textAlign: 'center', lineHeight: 24 },
  footer: { paddingHorizontal: 24, paddingBottom: 32, paddingTop: 16, gap: 20 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#ddd' },
  dotActive: { width: 24, borderRadius: 4 },
  nextBtn: {
    borderRadius: 18, paddingVertical: 16, alignItems: 'center',
    shadowOpacity: 0.2, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 4,
  },
  nextBtnText: { color: '#fff', fontSize: 17, fontWeight: '800' },
});
