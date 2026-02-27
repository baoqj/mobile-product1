/**
 * GradientBackground.tsx
 * A component that provides a gradient background for dark mode
 * Simulates deep ocean effect from shallow to deep sea
 */

import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';

interface GradientBackgroundProps {
  children?: React.ReactNode;
  style?: ViewStyle;
  /**
   * If true, the gradient will cover the entire screen (position: absolute)
   */
  absolute?: boolean;
}

/**
 * A gradient background component that shows:
 * - In light mode: solid white background
 * - In dark mode: deep ocean gradient (shallow to deep blue)
 */
export function GradientBackground({ children, style, absolute = false }: GradientBackgroundProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = Colors[colorScheme ?? 'light'];

  if (!isDark) {
    // Light mode: solid background
    return (
      <View style={[
        absolute ? styles.absoluteFill : styles.container,
        { backgroundColor: colors.background },
        style
      ]}>
        {children}
      </View>
    );
  }

  // Dark mode: ocean gradient
  return (
    <LinearGradient
      colors={[
        colors.gradientTop,
        colors.gradientMiddle,
        colors.gradientBottom,
      ]}
      locations={[0, 0.5, 1]}
      style={[
        absolute ? styles.absoluteFill : styles.container,
        style
      ]}
    >
      {children}
    </LinearGradient>
  );
}

/**
 * A card component with ocean-themed gradient for dark mode
 */
interface GradientCardProps {
  children?: React.ReactNode;
  style?: ViewStyle;
}

export function GradientCard({ children, style }: GradientCardProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = Colors[colorScheme ?? 'light'];

  if (!isDark) {
    // Light mode: solid card background
    return (
      <View style={[styles.card, { backgroundColor: colors.card }, style]}>
        {children}
      </View>
    );
  }

  // Dark mode: subtle gradient on card
  return (
    <LinearGradient
      colors={[
        '#122640', // Slightly lighter ocean blue at top
        '#0D1F35', // Card color in middle
        '#0A1829', // Slightly darker at bottom
      ]}
      locations={[0, 0.5, 1]}
      style={[styles.card, style]}
    >
      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  absoluteFill: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  card: {
    borderRadius: 12,
    overflow: 'hidden',
  },
});

export default GradientBackground;

