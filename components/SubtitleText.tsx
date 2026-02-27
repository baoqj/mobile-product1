/**
 * SubtitleText Component
 * Renders only the subtitle text overlay
 * Use with useSubtitleState hook for shared state
 */

import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import type { SubtitleCue } from '@/src/services/subtitle-service';

const { width: screenWidth } = Dimensions.get('window');

interface SubtitleTextProps {
  currentCue: SubtitleCue | null;
  subtitlesEnabled: boolean;
}

export function SubtitleText({ currentCue, subtitlesEnabled }: SubtitleTextProps) {
  if (!subtitlesEnabled || !currentCue) return null;

  return (
    <View style={styles.subtitleContainer}>
      <View style={styles.subtitleBackground}>
        <Text style={styles.subtitleText}>{currentCue.text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  subtitleContainer: {
    position: 'absolute',
    bottom: 250,
    left: 16,
    right: 16,
    alignItems: 'center',
    zIndex: 10,
  },
  subtitleBackground: {
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 4,
    maxWidth: screenWidth - 32,
  },
  subtitleText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 22,
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
});

