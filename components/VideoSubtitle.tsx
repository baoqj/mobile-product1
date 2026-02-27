/**
 * VideoSubtitle Component
 * Displays subtitles overlay on video with CC button and language selection
 *
 * CC Button Features:
 * - Positioned in the right side action buttons column (below Share)
 * - Shows current language code (EN/FR/ES/ZH) when enabled
 * - Shows "CC" when disabled (inverted colors)
 * - Tap to toggle subtitles on/off
 * - Long press to show horizontal language selector (slides out to the left)
 * - Grayed out when no subtitles are available
 */

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
} from 'react-native';
import {
  SubtitleCue,
  SubtitleLanguage,
  SubtitleTrack,
  fetchSubtitleManifest,
  fetchSubtitlesFromUrl,
  getCurrentCue,
  normalizeLanguageForDisplay,
} from '@/src/services/subtitle-service';

const { width: screenWidth } = Dimensions.get('window');

// Language codes for the horizontal selector
const LANGUAGE_CODES: { code: SubtitleLanguage; label: string }[] = [
  { code: 'en', label: 'EN' },
  { code: 'fr', label: 'FR' },
  { code: 'es', label: 'ES' },
  { code: 'zh', label: 'ZH' },
];

interface VideoSubtitleProps {
  videoId: string;
  category?: string;
  positionMillis: number;
  isVisible?: boolean;
  onToggleVisibility?: (visible: boolean) => void;
  // render only the subtitle text, or only the CC button
  renderMode?: 'full' | 'subtitle-only' | 'button-only';
}

export function VideoSubtitle({
  videoId,
  category = 'jd',
  positionMillis,
  isVisible = true,
  onToggleVisibility,
  renderMode = 'full',
}: VideoSubtitleProps) {
  // Map from display language code to track info (including URL)
  const [trackMap, setTrackMap] = useState<Map<SubtitleLanguage, SubtitleTrack>>(new Map());
  // 预加载所有语言的字幕内容
  const [allCuesMap, setAllCuesMap] = useState<Map<SubtitleLanguage, SubtitleCue[]>>(new Map());
  // Available languages (derived from manifest)
  const availableLanguages = useMemo(() => new Set(trackMap.keys()), [trackMap]);
  const hasAnySubtitles = useMemo(() => trackMap.size > 0, [trackMap]);

  // Subtitle state
  const [subtitlesEnabled, setSubtitlesEnabled] = useState(true);
  const [selectedLanguage, setSelectedLanguage] = useState<SubtitleLanguage>('en');
  const [showLanguageSelector, setShowLanguageSelector] = useState(false);

  // Animation for horizontal language selector
  const slideAnim = useRef(new Animated.Value(0)).current;

  // Fetch manifest and preload ALL subtitles when video changes
  useEffect(() => {
    const loadManifestAndSubtitles = async () => {
      if (!videoId) {
        setTrackMap(new Map());
        setAllCuesMap(new Map());
        return;
      }

      console.log(`[VideoSubtitle] Loading manifest for video: ${videoId}`);
      const m = await fetchSubtitleManifest(category, videoId);

      if (m && m.tracks.length > 0) {
        // Build track map: display language -> track info
        const map = new Map<SubtitleLanguage, SubtitleTrack>();
        for (const track of m.tracks) {
          const displayLang = normalizeLanguageForDisplay(track.lang);
          map.set(displayLang, track);
          console.log(`[VideoSubtitle] Track: ${track.lang} -> ${displayLang} (${track.url})`);
        }
        setTrackMap(map);

        // 设置默认语言：使用 manifest 中的 default 字段（视频原语种）
        const defaultLang = normalizeLanguageForDisplay(m.default);
        if (map.has(defaultLang)) {
          setSelectedLanguage(defaultLang);
          console.log(`[VideoSubtitle] Default language (from manifest): ${defaultLang}`);
        } else {
          // 如果原语种不可用，使用第一个可用语言
          const firstAvailable = Array.from(map.keys())[0];
          if (firstAvailable) {
            setSelectedLanguage(firstAvailable);
            console.log(`[VideoSubtitle] Fallback language: ${firstAvailable}`);
          }
        }

        // 预加载所有语言的字幕内容
        console.log(`[VideoSubtitle] Preloading all ${map.size} subtitle tracks...`);
        const cuesMap = new Map<SubtitleLanguage, SubtitleCue[]>();
        const loadPromises = Array.from(map.entries()).map(async ([lang, track]) => {
          try {
            const loadedCues = await fetchSubtitlesFromUrl(track.url);
            cuesMap.set(lang, loadedCues);
            console.log(`[VideoSubtitle] Preloaded ${loadedCues.length} cues for ${lang}`);
          } catch (error) {
            console.error(`[VideoSubtitle] Failed to preload ${lang}:`, error);
            cuesMap.set(lang, []);
          }
        });
        await Promise.all(loadPromises);
        setAllCuesMap(cuesMap);
        console.log(`[VideoSubtitle] All subtitles preloaded: ${cuesMap.size} languages`);
      } else {
        setTrackMap(new Map());
        setAllCuesMap(new Map());
      }
    };

    loadManifestAndSubtitles();
  }, [videoId, category]);

  // Get cues for current selected language
  const cues = useMemo(() => {
    const langCues = allCuesMap.get(selectedLanguage) || [];
    console.log(`[VideoSubtitle] Getting cues for ${selectedLanguage}: ${langCues.length} cues, allCuesMap has ${allCuesMap.size} languages: [${Array.from(allCuesMap.keys()).join(', ')}]`);
    return langCues;
  }, [allCuesMap, selectedLanguage]);

  // Get current cue based on position
  const currentCue = useMemo(() => {
    if (!subtitlesEnabled || cues.length === 0) return null;
    const positionSeconds = positionMillis / 1000;
    return getCurrentCue(cues, positionSeconds);
  }, [cues, positionMillis, subtitlesEnabled]);

  // Toggle subtitles
  const handleToggleSubtitles = useCallback(() => {
    const newValue = !subtitlesEnabled;
    setSubtitlesEnabled(newValue);
    onToggleVisibility?.(newValue);
    // Hide language selector when toggling off
    if (!newValue && showLanguageSelector) {
      hideLanguageSelector();
    }
  }, [subtitlesEnabled, onToggleVisibility, showLanguageSelector]);

  // Show language selector (slide out to the left)
  const showLanguageSelectorFn = useCallback(() => {
    setShowLanguageSelector(true);
    Animated.spring(slideAnim, {
      toValue: 1,
      useNativeDriver: true,
      tension: 50,
      friction: 8,
    }).start();
  }, [slideAnim]);

  // Hide language selector
  const hideLanguageSelector = useCallback(() => {
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      setShowLanguageSelector(false);
    });
  }, [slideAnim]);

  // Select language
  const handleSelectLanguage = useCallback((lang: SubtitleLanguage) => {
    console.log(`[VideoSubtitle] User selected language: ${lang}, current: ${selectedLanguage}`);
    console.log(`[VideoSubtitle] Available in allCuesMap: ${allCuesMap.has(lang)}, cues count: ${allCuesMap.get(lang)?.length || 0}`);
    setSelectedLanguage(lang);
    // Enable subtitles when selecting a language
    if (!subtitlesEnabled) {
      setSubtitlesEnabled(true);
      onToggleVisibility?.(true);
    }
    hideLanguageSelector();
  }, [subtitlesEnabled, onToggleVisibility, hideLanguageSelector, selectedLanguage, allCuesMap]);

  // Handle long press on CC button
  const handleLongPress = useCallback(() => {
    if (showLanguageSelector) {
      hideLanguageSelector();
    } else {
      showLanguageSelectorFn();
    }
  }, [showLanguageSelector, hideLanguageSelector, showLanguageSelectorFn]);

  // Get current language label
  const currentLangLabel = useMemo(() => {
    const langInfo = LANGUAGE_CODES.find(l => l.code === selectedLanguage);
    return langInfo?.label || 'EN';
  }, [selectedLanguage]);

  if (!isVisible) return null;

  // Render only subtitle text
  const renderSubtitleText = () => {
    if (!subtitlesEnabled || !currentCue) return null;
    return (
      <View style={styles.subtitleContainer}>
        <View style={styles.subtitleBackground}>
          <Text style={styles.subtitleText}>{currentCue.text}</Text>
        </View>
      </View>
    );
  };

  // Render CC button with horizontal language selector
  const renderCCButton = () => {
    // If no subtitles available for any language, show disabled CC button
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

    // Calculate slide animation - language buttons slide from right to left
    // Position the buttons right next to CC button (to its left)
    const translateX = slideAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [160, 0], // Start hidden to the right, slide to visible position
    });

    return (
      <View style={styles.ccButtonWrapper}>
        {/* Language selector buttons (positioned to the left of CC button) */}
        <Animated.View
          style={[
            styles.languageSelectorContainer,
            {
              transform: [{ translateX }],
              opacity: slideAnim,
            },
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
                onPress={() => isAvailable && handleSelectLanguage(lang.code)}
                activeOpacity={isAvailable ? 0.8 : 1}
                disabled={!isAvailable}
              >
                <Text style={[
                  styles.languageBtnText,
                  isSelected && styles.languageBtnTextActive,
                  !isAvailable && styles.languageBtnTextDisabled,
                ]}>
                  {lang.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </Animated.View>

        {/* Main CC Button */}
        <TouchableOpacity
          style={styles.ccButton}
          onPress={handleToggleSubtitles}
          onLongPress={handleLongPress}
          delayLongPress={300}
          activeOpacity={0.8}
        >
          <View style={[
            styles.ccButtonInner,
            subtitlesEnabled ? styles.ccButtonActive : styles.ccButtonInactive,
          ]}>
            <Text style={[
              styles.ccButtonText,
              subtitlesEnabled ? styles.ccButtonTextActive : styles.ccButtonTextInactive,
            ]}>
              {subtitlesEnabled ? currentLangLabel : 'CC'}
            </Text>
          </View>
        </TouchableOpacity>
      </View>
    );
  };

  // Render based on mode
  if (renderMode === 'subtitle-only') {
    return renderSubtitleText();
  }

  if (renderMode === 'button-only') {
    return renderCCButton();
  }

  // Full mode: render both
  return (
    <>
      {renderSubtitleText()}
      {renderCCButton()}
    </>
  );
}

const styles = StyleSheet.create({
  subtitleContainer: {
    position: 'absolute',
    bottom: 140,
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
  // CC Button wrapper - contains button and language selector
  ccButtonWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  // Main CC button
  ccButton: {
    zIndex: 20,
  },
  ccButtonInner: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ccButtonActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
  },
  ccButtonInactive: {
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.5)',
  },
  ccButtonDisabled: {
    backgroundColor: 'rgba(128, 128, 128, 0.3)',
    borderWidth: 1,
    borderColor: 'rgba(128, 128, 128, 0.5)',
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
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(128, 128, 128, 0.8)',
  },
  // Horizontal language selector (positioned to the left of CC button)
  languageSelectorContainer: {
    position: 'absolute',
    right: 48, // Right next to CC button
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    zIndex: 19,
  },
  languageBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  languageBtnActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderColor: '#007AFF',
  },
  languageBtnDisabled: {
    backgroundColor: 'rgba(80, 80, 80, 0.5)',
    borderColor: 'rgba(100, 100, 100, 0.5)',
  },
  languageBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#fff',
  },
  languageBtnTextActive: {
    color: '#007AFF',
  },
  languageBtnTextDisabled: {
    color: 'rgba(150, 150, 150, 0.7)',
  },
});

