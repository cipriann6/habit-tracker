import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, DARK_COLORS } from './theme';
import { useApp } from './AppContext';
import { playPop } from './audio';

interface Quote {
  text: string;
  author: string;
}

const QUOTES: Record<string, Quote[]> = {
  Discipline: [
    { text: 'We are what we repeatedly do. Excellence, then, is not an act, but a habit.', author: 'Aristotle' },
    { text: 'Discipline is the bridge between goals and accomplishment.', author: 'Jim Rohn' },
    { text: 'The secret of your success is determined by your daily agenda.', author: 'John Maxwell' },
    { text: "Don't count the days, make the days count.", author: 'Muhammad Ali' },
    { text: 'Success is the sum of small efforts repeated day in and day out.', author: 'Robert Collier' },
    { text: 'With self-discipline, most anything is possible.', author: 'Theodore Roosevelt' },
    { text: "It's not about having time. It's about making time.", author: 'Unknown' },
    { text: 'Push yourself because no one else is going to do it for you.', author: 'Unknown' },
    { text: 'A little progress each day adds up to big results.', author: 'Satya Nani' },
    { text: 'The pain of discipline is far less than the pain of regret.', author: 'Sarah Bombell' },
  ],
  Consistency: [
    { text: "It's not what we do once in a while that shapes our lives, but what we do consistently.", author: 'Tony Robbins' },
    { text: 'Consistency is what transforms average into excellence.', author: 'Unknown' },
    { text: 'Show up every day, not just when inspiration strikes.', author: 'Unknown' },
    { text: 'Your future is created by what you do today, not tomorrow.', author: 'Robert Kiyosaki' },
    { text: 'Fall seven times, stand up eight.', author: 'Japanese Proverb' },
    { text: 'Be consistent in your actions, your words, your demeanor.', author: 'Unknown' },
    { text: 'Small daily improvements over time lead to stunning results.', author: 'Robin Sharma' },
    { text: 'Champions keep playing until they get it right.', author: 'Billie Jean King' },
    { text: 'The difference between try and triumph is just a little umph!', author: 'Marvin Phillips' },
    { text: "Success doesn't come from what you do occasionally. It comes from what you do consistently.", author: 'Marie Forleo' },
  ],
  Mindset: [
    { text: "Whether you think you can or think you can't, you're right.", author: 'Henry Ford' },
    { text: 'The mind is everything. What you think, you become.', author: 'Buddha' },
    { text: 'You are capable of more than you know.', author: 'E.O. Wilson' },
    { text: "Believe you can and you're halfway there.", author: 'Theodore Roosevelt' },
    { text: 'The only limits in life are the ones you make.', author: 'Unknown' },
    { text: 'Change your thoughts and you change your world.', author: 'Norman Vincent Peale' },
    { text: "You don't rise to the level of your goals, you fall to the level of your systems.", author: 'James Clear' },
    { text: 'Progress is progress, no matter how small.', author: 'Unknown' },
    { text: 'Every expert was once a beginner.', author: 'Helen Hayes' },
    { text: "Don't wish it were easier; wish you were better.", author: 'Jim Rohn' },
  ],
};

const CATEGORIES = Object.keys(QUOTES) as Array<keyof typeof QUOTES>;
const CATEGORY_COLORS: Record<string, string> = {
  Discipline: COLORS.purple,
  Consistency: COLORS.teal,
  Mindset: COLORS.orange,
};

function getRandomQuote(): { quote: Quote; category: string } {
  const category = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
  const list = QUOTES[category];
  const quote = list[Math.floor(Math.random() * list.length)];
  return { quote, category };
}

export function MotivationScreen() {
  const { isDarkMode } = useApp();
  const C = isDarkMode ? DARK_COLORS : COLORS;
  const [selectedCategory, setSelectedCategory] = useState(CATEGORIES[0]);
  const [showPopup, setShowPopup] = useState(true);
  const [popupContent] = useState(() => getRandomQuote());
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }).start();
  }, []);

  const categoryColor = CATEGORY_COLORS[selectedCategory];

  async function handleDismiss() {
    await playPop();
    setShowPopup(false);
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.screenTitle, { color: C.dark }]}>Motivation</Text>
        <Text style={[styles.screenSub, { color: C.gray }]}>
          Come back here whenever you need a boost. 💪
        </Text>

        <View style={styles.tabs}>
          {CATEGORIES.map(cat => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.tab,
                { backgroundColor: C.card, borderColor: C.border2 },
                selectedCategory === cat && { backgroundColor: CATEGORY_COLORS[cat], borderColor: CATEGORY_COLORS[cat] },
              ]}
              onPress={() => setSelectedCategory(cat)}
            >
              <Text style={[styles.tabText, { color: C.gray }, selectedCategory === cat && styles.tabTextActive]}>
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Animated.View style={{ opacity: fadeAnim }}>
          {QUOTES[selectedCategory].map((q, idx) => (
            <View key={idx} style={[styles.quoteCard, { backgroundColor: C.card, borderLeftColor: categoryColor }]}>
              <Text style={[styles.quoteText, { color: C.dark }]}>"{q.text}"</Text>
              <Text style={[styles.quoteAuthor, { color: categoryColor }]}>— {q.author}</Text>
            </View>
          ))}
        </Animated.View>
      </ScrollView>

      <Modal visible={showPopup} transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={[styles.popup, { backgroundColor: C.card }]}>
            <Text style={styles.popupEmoji}>
              {popupContent.category === 'Discipline' ? '🎯' :
               popupContent.category === 'Consistency' ? '🔄' : '🧠'}
            </Text>
            <Text style={[styles.popupCategory, { color: CATEGORY_COLORS[popupContent.category] }]}>
              {popupContent.category}
            </Text>
            <Text style={[styles.popupQuote, { color: C.dark }]}>"{popupContent.quote.text}"</Text>
            <Text style={[styles.popupAuthor, { color: CATEGORY_COLORS[popupContent.category] }]}>
              — {popupContent.quote.author}
            </Text>
            <Text style={[styles.popupNote, { color: C.gray }]}>
              Explore more quotes here whenever you need a little push.
            </Text>
            <TouchableOpacity
              style={[styles.dismissBtn, { backgroundColor: CATEGORY_COLORS[popupContent.category] }]}
              onPress={handleDismiss}
            >
              <Text style={styles.dismissBtnText}>Got it! 💪</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 24, paddingBottom: 48 },
  screenTitle: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5, marginBottom: 4 },
  screenSub: { fontSize: 14, marginBottom: 20 },
  tabs: { flexDirection: 'row', gap: 8, marginBottom: 20 },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center', borderWidth: 1 },
  tabText: { fontSize: 13, fontWeight: '700' },
  tabTextActive: { color: '#fff' },
  quoteCard: {
    borderRadius: 16, padding: 18, marginBottom: 12, borderLeftWidth: 4,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 }, elevation: 1,
  },
  quoteText: { fontSize: 15, lineHeight: 23, fontStyle: 'italic', marginBottom: 8 },
  quoteAuthor: { fontSize: 13, fontWeight: '700' },
  overlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center', alignItems: 'center', padding: 28,
  },
  popup: {
    borderRadius: 24, padding: 28, width: '100%', alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 }, elevation: 12,
  },
  popupEmoji: { fontSize: 44, marginBottom: 8 },
  popupCategory: { fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 14 },
  popupQuote: { fontSize: 16, lineHeight: 25, fontStyle: 'italic', textAlign: 'center', marginBottom: 10 },
  popupAuthor: { fontSize: 13, fontWeight: '700', marginBottom: 16 },
  popupNote: { fontSize: 13, textAlign: 'center', lineHeight: 19, marginBottom: 20 },
  dismissBtn: { borderRadius: 14, paddingVertical: 14, paddingHorizontal: 32, alignItems: 'center' },
  dismissBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
});
