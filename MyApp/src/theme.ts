export const COLORS = {
  // Accent (same in both modes)
  purple: '#6C63FF',
  lightPurple: '#EEEEFF',
  pink: '#FF6584',
  teal: '#43D9AD',
  orange: '#FF9F43',
  blue: '#54A0FF',
  // Semantic (light mode)
  bg: '#F7F7FB',
  card: '#FFFFFF',
  input: '#FFFFFF',
  dark: '#1a1a2e',
  gray: '#888888',
  muted: '#bbbbbb',
  lightGray: '#e0e0e0',
  border: '#f0f0f0',
  border2: '#e8e8e8',
  rowDivider: '#f5f5f5',
  stepBg: '#F0F0F5',
  // keep 'white' as alias for card (backward compat)
  white: '#FFFFFF',
};

export const DARK_COLORS: typeof COLORS = {
  purple: '#6C63FF',
  lightPurple: '#2a2450',
  pink: '#FF6584',
  teal: '#43D9AD',
  orange: '#FF9F43',
  blue: '#54A0FF',
  bg: '#13131f',
  card: '#1e1e30',
  input: '#252540',
  dark: '#f0f0f8',
  gray: '#9090aa',
  muted: '#505060',
  lightGray: '#2a2a40',
  border: '#2a2a40',
  border2: '#2a2a40',
  rowDivider: '#252538',
  stepBg: '#252538',
  white: '#1e1e30',
};

export const HABIT_COLORS = [
  '#6C63FF',
  '#FF6584',
  '#43D9AD',
  '#FF9F43',
  '#54A0FF',
];

export const HABIT_EMOJIS = [
  '💧', '🏃', '📚', '🧘', '🍎',
  '💪', '✍️', '🎯', '🌙', '⭐',
  '🎨', '🎵', '🌿', '🚴', '🏊',
  '☕', '🧠', '💊', '🦷', '🛌',
  '🚶', '🥗', '📝', '🌅', '🏋️',
  '🤸', '🧹', '🎮', '🫁', '🔋',
];

export interface VolumeConfig {
  unit: string;
  defaultTarget: number;
}

const VOLUME_CONFIGS: Record<string, VolumeConfig> = {
  '💧': { unit: 'glasses', defaultTarget: 8 },
  '🏃': { unit: 'km', defaultTarget: 5 },
  '🧘': { unit: 'min', defaultTarget: 10 },
  '📚': { unit: 'pages', defaultTarget: 10 },
  '☕': { unit: 'cups', defaultTarget: 3 },
  '🚴': { unit: 'km', defaultTarget: 10 },
  '🏊': { unit: 'laps', defaultTarget: 10 },
  '🏋️': { unit: 'sets', defaultTarget: 5 },
  '🤸': { unit: 'min', defaultTarget: 10 },
  '🚶': { unit: 'km', defaultTarget: 5 },
  '💪': { unit: 'sets', defaultTarget: 5 },
  '🥗': { unit: 'meals', defaultTarget: 3 },
  '✍️': { unit: 'pages', defaultTarget: 3 },
  '📝': { unit: 'entries', defaultTarget: 3 },
  '🎨': { unit: 'min', defaultTarget: 10 },
  '🎵': { unit: 'min', defaultTarget: 10 },
  '🫁': { unit: 'min', defaultTarget: 10 },
};

const DEFAULT_VOLUME_CONFIG: VolumeConfig = { unit: 'times', defaultTarget: 3 };

export function getVolumeConfig(emoji: string): VolumeConfig {
  return VOLUME_CONFIGS[emoji] ?? DEFAULT_VOLUME_CONFIG;
}
