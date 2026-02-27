/**
 * SubtitleCCButton Component
 * Renders the CC button with language selector
 * Use with useSubtitleState hook for shared state
 */

import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
} from 'react-native';
import type { SubtitleLanguage } from '@/src/services/subtitle-service';
import type { SubtitleState } from '@/src/hooks/useSubtitleState';

const LANGUAGE_CODES: { code: SubtitleLanguage; label: string }[] = [
  { code: 'en', label: 'EN' },
  { code: 'fr', label: 'FR' },
  { code: 'es', label: 'ES' },
  { code: 'zh', label: 'ZH' },
];

interface SubtitleCCButtonProps {
  state: SubtitleState;
}

export function SubtitleCCButton({ state }: SubtitleCCButtonProps) {
  const {
    subtitlesEnabled,
    selectedLanguage,
    showLanguageSelector,
    hasAnySubtitles,
    availableLanguages,
    currentLangLabel,
    slideAnim,
    toggleSubtitles,
    selectLanguage,
    toggleLanguageSelector,
  } = state;

  // Disabled state
  if (!hasAnySubtitles) {
    return (
      <View style={styles.ccButtonWrapper}>
        <View style={styles.ccButton}>
          <View style={[styles.ccButtonInner, styles.ccButtonDisabled]}>
            <Text style={styles.ccButtonTextDisabled}>CC</Text>
          </View>
        </View>
      </View>
    );
  }

  // Slide animation
  const translateX = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [160, 0],
  });

  return (
    <View style={styles.ccButtonWrapper}>
      {/* Language selector */}
      <Animated.View
        style={[
          styles.languageSelectorContainer,
          { transform: [{ translateX }], opacity: slideAnim },
        ]}
        pointerEvents={showLanguageSelector ? 'auto' : 'none'}
      >
        {LANGUAGE_CODES.map((lang) => {
          const isAvailable = availableLanguages.has(lang.code);
          const isSelected = lang.code === selectedLanguage;

          return (
            <TouchableOpacity
              key={lang.code}
              style={[
                styles.languageBtn,
                isSelected && styles.languageBtnActive,
                !isAvailable && styles.languageBtnDisabled,
              ]}
              onPress={() => isAvailable && selectLanguage(lang.code)}
              activeOpacity={isAvailable ? 0.8 : 1}
              disabled={!isAvailable}
            >
              <Text
                style={[
                  styles.languageBtnText,
                  isSelected && styles.languageBtnTextActive,
                  !isAvailable && styles.languageBtnTextDisabled,
                ]}
              >
                {lang.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </Animated.View>

      {/* Main CC Button */}
      <TouchableOpacity
        style={styles.ccButton}
        onPress={toggleSubtitles}
        onLongPress={toggleLanguageSelector}
        delayLongPress={300}
        activeOpacity={0.8}
      >
        <View
          style={[
            styles.ccButtonInner,
            subtitlesEnabled ? styles.ccButtonActive : styles.ccButtonInactive,
          ]}
        >
          <Text
            style={[
              styles.ccButtonText,
              subtitlesEnabled ? styles.ccButtonTextActive : styles.ccButtonTextInactive,
            ]}
          >
            {subtitlesEnabled ? currentLangLabel : 'CC'}
          </Text>
        </View>
      </TouchableOpacity>
      {/* <Text style={styles.labelText}>CC</Text> */}
    </View>
  );
}

const styles = StyleSheet.create({
  ccButtonWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  languageSelectorContainer: {
    position: 'absolute',
    right: 44, // CC按钮宽度 + 间距
    top: 0,
    flexDirection: 'row',
    gap: 4,
  },
  languageBtn: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  languageBtnActive: {
    backgroundColor: '#fff',
  },
  languageBtnDisabled: {
    backgroundColor: 'rgba(100,100,100,0.3)',
  },
  languageBtnText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  languageBtnTextActive: {
    color: '#000',
  },
  languageBtnTextDisabled: {
    color: 'rgba(150,150,150,0.8)',
  },
  ccButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ccButtonInner: {
    width: 36,
    height: 28,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  ccButtonActive: {
    backgroundColor: '#fff',
    borderColor: '#fff',
  },
  ccButtonInactive: {
    backgroundColor: 'transparent',
    borderColor: '#fff',
  },
  ccButtonDisabled: {
    backgroundColor: 'rgba(100,100,100,0.5)',
    borderColor: 'rgba(150,150,150,0.5)',
  },
  ccButtonText: {
    fontSize: 12,
    fontWeight: '700',
  },
  ccButtonTextActive: {
    color: '#000',
  },
  ccButtonTextInactive: {
    color: '#fff',
  },
  ccButtonTextDisabled: {
    color: 'rgba(150,150,150,0.8)',
  },
  labelText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
    marginTop: 4,
  },
});

