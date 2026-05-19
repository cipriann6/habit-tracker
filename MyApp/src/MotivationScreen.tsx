import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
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
import { useAuth } from './AuthContext';
import { playPop } from './audio';
import { getCachedNudge, refreshCoachingNudge, getReflectionSummary } from './lib/aiCoach';
import { scheduleCoachingNotification } from './notifications';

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

const CATEGORY_EMOJIS: Record<string, string> = {
  Discipline: '🎯',
  Consistency: '🔄',
  Mindset: '🧠',
};

function getRandomQuote(): { quote: Quote; category: string } {
  const category = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
  const list = QUOTES[category];
  const quote = list[Math.floor(Math.random() * list.length)];
  return { quote, category };
}

export function MotivationScreen() {
  const { isDarkMode } = useApp();
  const { user } = useAuth();
  const C = isDarkMode ? DARK_COLORS : COLORS;

  const [selectedCategory, setSelectedCategory] = useState(CATEGORIES[0]);
  const [showPopup, setShowPopup] = useState(true);
  const [popupContent] = useState(() => getRandomQuote());
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const [nudge, setNudge] = useState('');
  const [nudgeLoading, setNudgeLoading] = useState(false);
  const [nudgeError, setNudgeError] = useState('');
  const [nudgeHidden, setNudgeHidden] = useState(false);

  const [reflection, setReflection] = useState('');
  const [reflectionLoading, setReflectionLoading] = useState(false);
  const [reflectionError, setReflectionError] = useState('');
  const [reflectionPeriod, setReflectionPeriod] = useState<'week' | 'month'>('week');
  const [reflectionHidden, setReflectionHidden] = useState(false);

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }).start();
  }, [fadeAnim]);

  // Stale-while-revalidate: show cached nudge immediately, refresh in background if stale
  useEffect(() => {
    if (!user) return;
    getCachedNudge().then(async (cached) => {
      if (cached) {
        setNudge(cached.message);
        if (cached.fresh) return;
      } else {
        setNudgeLoading(true);
      }
      try {
        const msg = await refreshCoachingNudge();
        setNudge(msg);
        void scheduleCoachingNotification();
      } catch (e) {
        if (!cached) setNudgeError(e instanceof Error ? e.message : String(e));
      } finally {
        setNudgeLoading(false);
      }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  useEffect(() => {
    setReflection('');
    setReflectionError('');
  }, [reflectionPeriod]);

  async function handleRefreshNudge() {
    setNudgeLoading(true);
    setNudgeError('');
    try {
      const msg = await refreshCoachingNudge();
      setNudge(msg);
      void scheduleCoachingNotification();
    } catch (e) {
      setNudgeError(e instanceof Error ? e.message : String(e));
    } finally {
      setNudgeLoading(false);
    }
  }

  async function fetchReflection() {
    setReflectionLoading(true);
    setReflectionError('');
    setReflection('');
    try {
      setReflection(await getReflectionSummary(reflectionPeriod));
    } catch (e) {
      setReflectionError(e instanceof Error ? e.message : String(e));
    } finally {
      setReflectionLoading(false);
    }
  }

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

        {user && (
          <>
            {/* AI Coach nudge — auto-loaded, stale-while-revalidate */}
            <View style={[styles.aiCard, { backgroundColor: C.card }]}>
              <View style={styles.aiCardHeader}>
                <Text style={styles.aiCardEmoji}>🤖</Text>
                <Text style={[styles.aiCardTitle, { color: C.dark }]}>AI Coach</Text>
                <TouchableOpacity
                  onPress={handleRefreshNudge}
                  disabled={nudgeLoading}
                  style={styles.refreshBtn}
                >
                  <Text style={[styles.refreshText, { color: COLORS.purple }]}>
                    {nudgeLoading ? '...' : '↻ Refresh'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setNudgeHidden(h => !h)} style={styles.refreshBtn}>
                  <Text style={[styles.refreshText, { color: C.gray }]}>
                    {nudgeHidden ? '▾ Show' : '▴ Hide'}
                  </Text>
                </TouchableOpacity>
              </View>
              {!nudgeHidden && (
                nudgeLoading && !nudge ? (
                  <ActivityIndicator size="small" color={COLORS.purple} style={styles.loader} />
                ) : nudgeError ? (
                  <Text style={[styles.aiError, { color: C.gray }]}>{nudgeError}</Text>
                ) : nudge ? (
                  <Text style={[styles.aiMessage, { color: C.dark }]}>{nudge}</Text>
                ) : null
              )}
            </View>

            {/* Reflection — on-demand, always fetches fresh */}
            <View style={[styles.aiCard, { backgroundColor: C.card }]}>
              <View style={styles.aiCardHeader}>
                <Text style={styles.aiCardEmoji}>📊</Text>
                <Text style={[styles.aiCardTitle, { color: C.dark }]}>Reflection</Text>
                <TouchableOpacity onPress={() => setReflectionHidden(h => !h)} style={styles.refreshBtn}>
                  <Text style={[styles.refreshText, { color: C.gray }]}>
                    {reflectionHidden ? '▾ Show' : '▴ Hide'}
                  </Text>
                </TouchableOpacity>
              </View>
              {!reflectionHidden && (
                <>
                  <View style={styles.periodToggle}>
                    {(['week', 'month'] as const).map(p => (
                      <TouchableOpacity
                        key={p}
                        style={[
                          styles.periodBtn,
                          { borderColor: C.border2 },
                          reflectionPeriod === p && { backgroundColor: COLORS.purple, borderColor: COLORS.purple },
                        ]}
                        onPress={() => setReflectionPeriod(p)}
                        disabled={reflectionLoading}
                      >
                        <Text
                          style={[
                            styles.periodBtnText,
                            { color: C.gray },
                            reflectionPeriod === p && { color: '#fff' },
                          ]}
                        >
                          {p === 'week' ? 'This Week' : 'This Month'}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  {reflectionLoading ? (
                    <ActivityIndicator size="small" color={COLORS.purple} style={styles.loader} />
                  ) : reflectionError ? (
                    <Text style={[styles.aiError, { color: C.gray }]}>{reflectionError}</Text>
                  ) : reflection ? (
                    <Text style={[styles.aiMessage, { color: C.dark }]}>{reflection}</Text>
                  ) : null}
                  <TouchableOpacity
                    onPress={fetchReflection}
                    disabled={reflectionLoading}
                    style={[styles.generateBtn, { backgroundColor: COLORS.purple }]}
                  >
                    <Text style={styles.generateBtnText}>
                      {reflectionLoading ? 'Generating...' : reflection ? '↻ Regenerate' : '✨ Generate Reflection'}
                    </Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </>
        )}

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
                {CATEGORY_EMOJIS[cat]} {cat}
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
  aiCard: {
    borderRadius: 20, padding: 20, marginBottom: 16,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 }, elevation: 2,
  },
  aiCardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  aiCardEmoji: { fontSize: 20, marginRight: 8 },
  aiCardTitle: { fontSize: 17, fontWeight: '800', flex: 1 },
  refreshBtn: { paddingVertical: 4, paddingHorizontal: 8 },
  refreshText: { fontSize: 14, fontWeight: '700' },
  loader: { marginVertical: 8 },
  aiMessage: { fontSize: 15, lineHeight: 24 },
  aiError: { fontSize: 14, fontStyle: 'italic', marginVertical: 4 },
  periodToggle: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  periodBtn: { flex: 1, paddingVertical: 9, borderRadius: 12, alignItems: 'center', borderWidth: 1.5 },
  periodBtnText: { fontSize: 13, fontWeight: '600' },
  generateBtn: { borderRadius: 14, paddingVertical: 13, alignItems: 'center', marginTop: 14 },
  generateBtnText: { color: '#fff', fontSize: 15, fontWeight: '800' },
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
