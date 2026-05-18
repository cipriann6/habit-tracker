# Habit Tracker

A React Native habit tracking app built with Expo. Track daily habits and volume goals, run streak challenges, and stay motivated.

## Features

- **Two habit types** — *Daily* (one tap to complete) and *Volume* (tap to increment toward a target, e.g. 8 glasses of water)
- **Challenges** — Commit to a 3, 7, 14, 21, or 30-day streak goal with a celebration on completion
- **Streaks** — Automatic streak tracking with a fire counter on each habit card
- **Stats** — Weekly completion bar chart and all-time volume totals per habit
- **Reminders** — Global morning/evening notifications plus per-habit custom times
- **Motivation** — Categorised quotes (Discipline / Consistency / Mindset) with a daily popup
- **Dark mode** — Full dark theme toggle in Settings
- **Haptics & sounds** — Haptic feedback and chime sounds on completion; celebration fanfare when all habits are done for the day

## Tech stack

- [Expo](https://expo.dev) SDK 54 (New Architecture enabled)
- React 19 / React Native 0.81
- `@react-navigation/native-stack` + `@react-navigation/bottom-tabs`
- `@react-native-async-storage/async-storage` for persistence
- `expo-av` for audio, `expo-haptics` for haptic feedback, `expo-notifications` for reminders

## Getting started

```bash
cd MyApp
npm install
npx expo start
```

Scan the QR code with [Expo Go](https://expo.dev/go) on your device.

## Project structure

```
MyApp/
  App.tsx              # Navigation setup (root stack + bottom tabs)
  src/
    AppContext.tsx      # Global state (habits, settings, dark mode)
    storage.ts         # AsyncStorage persistence (appstate_v2)
    types.ts           # Shared TypeScript types
    theme.ts           # Color palettes, habit emojis, volume configs
    utils.ts           # Date helpers, streak/challenge logic
    audio.ts           # Sound playback (chime, celebration, pop)
    notifications.ts   # Expo notifications scheduling
    HomeScreen.tsx     # Today tab — habit list + celebration overlay
    HabitCard.tsx      # Individual habit row component
    StatsScreen.tsx    # Stats tab — weekly chart + totals
    LogScreen.tsx      # Log tab — history by date
    MotivationScreen.tsx # Motivation tab — quotes
    SettingsScreen.tsx # Settings tab — notifications, dark mode, dev tools
    AddHabitModal.tsx  # New habit creation modal
    OnboardingScreen.tsx # First-launch onboarding slides
    HabitPickerScreen.tsx # Preset habit picker after onboarding
    CelebrationOverlay.tsx # Full-screen particle celebration
  assets/
    chime.wav          # Habit completion sound
    celebrate.wav      # All-done / challenge fanfare
    pop.wav            # UI confirmation sound
  generate-sounds.js   # Node script to regenerate WAV assets
```
