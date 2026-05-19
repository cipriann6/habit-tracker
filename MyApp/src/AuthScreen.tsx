import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useApp } from './AppContext';
import { useAuth } from './AuthContext';
import { COLORS, DARK_COLORS } from './theme';

type Mode = 'signin' | 'signup' | 'forgot';

export function AuthScreen() {
  const { isDarkMode } = useApp();
  const { signIn, signUp, resetPassword } = useAuth();
  const C = isDarkMode ? DARK_COLORS : COLORS;

  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  function switchMode(next: Mode) {
    setMode(next);
    setResetSent(false);
    setPassword('');
  }

  const handleSubmit = async () => {
    if (!email.trim()) {
      Alert.alert('Missing email', 'Please enter your email address.');
      return;
    }
    if (mode !== 'forgot' && !password.trim()) {
      Alert.alert('Missing password', 'Please enter your password.');
      return;
    }
    setLoading(true);
    try {
      if (mode === 'signup') {
        await signUp(email.trim(), password);
        Alert.alert(
          'Check your email',
          'We sent you a confirmation link. Click it to activate your account, then sign in.',
        );
        switchMode('signin');
      } else if (mode === 'signin') {
        await signIn(email.trim(), password);
      } else {
        await resetPassword(email.trim());
        setResetSent(true);
      }
    } catch (err: any) {
      Alert.alert('Error', err.message ?? 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const title =
    mode === 'signup' ? 'Create account' :
    mode === 'forgot' ? 'Reset password' :
    'Welcome back';

  const subtitle =
    mode === 'signup' ? 'Sign up to sync your habits across devices' :
    mode === 'forgot' ? 'Enter your email and we\'ll send a reset link' :
    'Sign in to access your synced habits';

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: C.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.inner}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.logo}>🌱</Text>
        <Text style={[styles.title, { color: C.dark }]}>{title}</Text>
        <Text style={[styles.subtitle, { color: C.gray }]}>{subtitle}</Text>

        {resetSent ? (
          <View style={[styles.resetCard, { backgroundColor: C.card }]}>
            <Text style={styles.resetIcon}>📬</Text>
            <Text style={[styles.resetTitle, { color: C.dark }]}>Check your email</Text>
            <Text style={[styles.resetBody, { color: C.gray }]}>
              We sent a password reset link to{' '}
              <Text style={{ color: C.purple, fontWeight: '600' }}>{email.trim()}</Text>.
              Open it in your browser, set a new password, then come back and sign in.
            </Text>
            <TouchableOpacity onPress={() => switchMode('signin')} style={styles.toggle}>
              <Text style={[styles.toggleLink, { color: C.purple }]}>Back to sign in</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.fields}>
              <TextInput
                style={[styles.input, { backgroundColor: C.input, color: C.dark, borderColor: C.border }]}
                placeholder="Email"
                placeholderTextColor={C.gray}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
                returnKeyType={mode === 'forgot' ? 'done' : 'next'}
                onSubmitEditing={mode === 'forgot' ? handleSubmit : undefined}
              />
              {mode !== 'forgot' && (
                <TextInput
                  style={[styles.input, { backgroundColor: C.input, color: C.dark, borderColor: C.border }]}
                  placeholder="Password"
                  placeholderTextColor={C.gray}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  returnKeyType="done"
                  onSubmitEditing={handleSubmit}
                />
              )}
            </View>

            <TouchableOpacity
              style={[styles.button, { backgroundColor: C.purple }]}
              onPress={handleSubmit}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>
                  {mode === 'signup' ? 'Sign up' :
                   mode === 'forgot' ? 'Send reset email' :
                   'Sign in'}
                </Text>
              )}
            </TouchableOpacity>

            {mode === 'signin' && (
              <TouchableOpacity onPress={() => switchMode('forgot')} style={styles.forgotBtn}>
                <Text style={[styles.forgotText, { color: C.gray }]}>Forgot password?</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              onPress={() => switchMode(mode === 'signup' ? 'signin' : mode === 'forgot' ? 'signin' : 'signup')}
              style={styles.toggle}
            >
              <Text style={[styles.toggleText, { color: C.gray }]}>
                {mode === 'signup' ? 'Already have an account?  ' :
                 mode === 'forgot' ? 'Remembered it?  ' :
                 "Don't have an account?  "}
                <Text style={[styles.toggleLink, { color: C.purple }]}>
                  {mode === 'signup' ? 'Sign in' : mode === 'forgot' ? 'Sign in' : 'Sign up'}
                </Text>
              </Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  inner: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingVertical: 48,
  },
  logo: { fontSize: 64, textAlign: 'center', marginBottom: 16 },
  title: { fontSize: 28, fontWeight: '800', textAlign: 'center', letterSpacing: -0.5, marginBottom: 6 },
  subtitle: { fontSize: 15, textAlign: 'center', marginBottom: 36, lineHeight: 22 },
  fields: { gap: 12, marginBottom: 16 },
  input: {
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 16,
    fontSize: 16,
  },
  button: {
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    shadowColor: '#6C63FF',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700', letterSpacing: 0.3 },
  forgotBtn: { alignItems: 'center', marginTop: 14, paddingVertical: 4 },
  forgotText: { fontSize: 14 },
  toggle: { alignItems: 'center', marginTop: 20, paddingVertical: 8 },
  toggleText: { fontSize: 14 },
  toggleLink: { fontWeight: '600' },
  resetCard: {
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  resetIcon: { fontSize: 44, marginBottom: 12 },
  resetTitle: { fontSize: 20, fontWeight: '800', marginBottom: 10 },
  resetBody: { fontSize: 15, lineHeight: 23, textAlign: 'center' },
});
