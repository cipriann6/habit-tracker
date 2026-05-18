import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, Modal, StyleSheet, Text, View } from 'react-native';

const { width, height } = Dimensions.get('window');
const CX = width / 2;
const CY = height / 2;

const PARTICLE_COUNT = 14;
const PARTICLE_COLORS = [
  '#6C63FF', '#FF6584', '#43D9AD', '#FF9F43',
  '#54A0FF', '#FD79A8', '#00CEC9', '#FDCB6E',
];

interface Props {
  visible: boolean;
  emoji: string;
  message: string;
  color: string;
  onDismiss: () => void;
}

export function CelebrationOverlay({ visible, emoji, message, color, onDismiss }: Props) {
  const bgOpacity = useRef(new Animated.Value(0)).current;
  const emojiScale = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;

  const particles = useRef(
    Array.from({ length: PARTICLE_COUNT }, (_, i) => {
      const angle = (i / PARTICLE_COUNT) * 2 * Math.PI;
      const radius = 100 + Math.random() * 60;
      return {
        x: new Animated.Value(0),
        y: new Animated.Value(0),
        opacity: new Animated.Value(0),
        scale: new Animated.Value(0),
        targetX: Math.cos(angle) * radius,
        targetY: Math.sin(angle) * radius,
        color: PARTICLE_COLORS[i % PARTICLE_COLORS.length],
        size: 10 + Math.floor(Math.random() * 8),
      };
    }),
  ).current;

  useEffect(() => {
    if (!visible) return;

    bgOpacity.setValue(0);
    emojiScale.setValue(0);
    textOpacity.setValue(0);
    particles.forEach(p => {
      p.x.setValue(0);
      p.y.setValue(0);
      p.opacity.setValue(0);
      p.scale.setValue(0);
    });

    Animated.parallel([
      Animated.timing(bgOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.spring(emojiScale, {
        toValue: 1,
        tension: 70,
        friction: 5,
        useNativeDriver: true,
      }),
      Animated.timing(textOpacity, { toValue: 1, duration: 300, delay: 150, useNativeDriver: true }),
      ...particles.map(p =>
        Animated.parallel([
          Animated.timing(p.x, { toValue: p.targetX, duration: 700, useNativeDriver: true }),
          Animated.timing(p.y, { toValue: p.targetY, duration: 700, useNativeDriver: true }),
          Animated.sequence([
            Animated.timing(p.opacity, { toValue: 1, duration: 80, useNativeDriver: true }),
            Animated.timing(p.opacity, { toValue: 0, duration: 500, delay: 200, useNativeDriver: true }),
          ]),
          Animated.sequence([
            Animated.timing(p.scale, { toValue: 1, duration: 80, useNativeDriver: true }),
            Animated.timing(p.scale, { toValue: 0.2, duration: 620, useNativeDriver: true }),
          ]),
        ]),
      ),
    ]).start();

    const timer = setTimeout(() => {
      Animated.timing(bgOpacity, { toValue: 0, duration: 300, useNativeDriver: true }).start(
        () => onDismiss(),
      );
    }, 2000);

    return () => clearTimeout(timer);
  }, [visible]);

  if (!visible) return null;

  return (
    <Modal transparent animationType="none" visible={visible} onRequestClose={onDismiss}>
      <Animated.View style={[styles.overlay, { opacity: bgOpacity }]}>
        {particles.map((p, i) => (
          <Animated.View
            key={i}
            style={[
              styles.particle,
              {
                left: CX - p.size / 2,
                top: CY - p.size / 2,
                width: p.size,
                height: p.size,
                borderRadius: p.size / 2,
                backgroundColor: p.color,
                transform: [{ translateX: p.x }, { translateY: p.y }, { scale: p.scale }],
                opacity: p.opacity,
              },
            ]}
          />
        ))}

        <Animated.Text style={[styles.emoji, { transform: [{ scale: emojiScale }] }]}>
          {emoji}
        </Animated.Text>
        <Animated.Text style={[styles.message, { opacity: textOpacity, color }]}>
          {message}
        </Animated.Text>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  particle: {
    position: 'absolute',
  },
  emoji: {
    fontSize: 90,
    marginBottom: 16,
  },
  message: {
    fontSize: 26,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.5,
    paddingHorizontal: 32,
  },
});
