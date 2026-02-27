/**
 * useSubtitleState Hook
 * Manages shared subtitle state for video playback
 * Allows subtitle text and CC button to be rendered in different locations
 * while sharing the same state
 */

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Animated } from 'react-native';
import {
  SubtitleCue,
  SubtitleLanguage,
  SubtitleTrack,
  fetchSubtitleManifest,
  fetchSubtitlesFromUrl,
  getCurrentCue,
  normalizeLanguageForDisplay,
} from '@/src/services/subtitle-service';

export interface SubtitleState {
  // State
  subtitlesEnabled: boolean;
  selectedLanguage: SubtitleLanguage;
  showLanguageSelector: boolean;
  hasAnySubtitles: boolean;
  availableLanguages: Set<SubtitleLanguage>;
  currentCue: SubtitleCue | null;
  currentLangLabel: string;
  slideAnim: Animated.Value;

  // Actions
  toggleSubtitles: () => void;
  selectLanguage: (lang: SubtitleLanguage) => void;
  showLanguageSelectorFn: () => void;
  hideLanguageSelector: () => void;
  toggleLanguageSelector: () => void;
}

const LANGUAGE_CODES: { code: SubtitleLanguage; label: string }[] = [
  { code: 'en', label: 'EN' },
  { code: 'fr', label: 'FR' },
  { code: 'es', label: 'ES' },
  { code: 'zh', label: 'ZH' },
];

export function useSubtitleState(
  videoId: string | undefined,
  category: string = 'jd',
  positionMillis: number
): SubtitleState {
  // Map from display language code to track info
  const [trackMap, setTrackMap] = useState<Map<SubtitleLanguage, SubtitleTrack>>(new Map());
  // Preloaded cues for all languages
  const [allCuesMap, setAllCuesMap] = useState<Map<SubtitleLanguage, SubtitleCue[]>>(new Map());

  // Subtitle state - default to OFF
  const [subtitlesEnabled, setSubtitlesEnabled] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState<SubtitleLanguage>('en');
  const [showLanguageSelector, setShowLanguageSelector] = useState(false);

  // Animation for horizontal language selector
  const slideAnim = useRef(new Animated.Value(0)).current;

  // Derived state
  const availableLanguages = useMemo(() => new Set(trackMap.keys()), [trackMap]);
  const hasAnySubtitles = useMemo(() => trackMap.size > 0, [trackMap]);

  // Fetch manifest and preload ALL subtitles when video changes
  useEffect(() => {
    const loadManifestAndSubtitles = async () => {
      if (!videoId) {
        setTrackMap(new Map());
        setAllCuesMap(new Map());
        return;
      }

      console.log(`[useSubtitleState] Loading manifest for video: ${videoId}`);
      const m = await fetchSubtitleManifest(category, videoId);

      if (m && m.tracks.length > 0) {
        // Build track map
        const map = new Map<SubtitleLanguage, SubtitleTrack>();
        for (const track of m.tracks) {
          const displayLang = normalizeLanguageForDisplay(track.lang);
          map.set(displayLang, track);
        }
        setTrackMap(map);

        // Set default language
        const defaultLang = normalizeLanguageForDisplay(m.default);
        if (map.has(defaultLang)) {
          setSelectedLanguage(defaultLang);
        } else {
          const firstAvailable = Array.from(map.keys())[0];
          if (firstAvailable) {
            setSelectedLanguage(firstAvailable);
          }
        }

        // Preload all subtitles
        const cuesMap = new Map<SubtitleLanguage, SubtitleCue[]>();
        const loadPromises = Array.from(map.entries()).map(async ([lang, track]) => {
          try {
            const loadedCues = await fetchSubtitlesFromUrl(track.url);
            cuesMap.set(lang, loadedCues);
            console.log(`[useSubtitleState] Loaded ${loadedCues.length} cues for ${lang}`);
          } catch (error) {
            console.error(`[useSubtitleState] Failed to load ${lang}:`, error);
            cuesMap.set(lang, []);
          }
        });
        await Promise.all(loadPromises);
        setAllCuesMap(cuesMap);
      } else {
        setTrackMap(new Map());
        setAllCuesMap(new Map());
      }
    };

    loadManifestAndSubtitles();
  }, [videoId, category]);

  // Get cues for current language
  const cues = useMemo(() => {
    return allCuesMap.get(selectedLanguage) || [];
  }, [allCuesMap, selectedLanguage]);

  // Get current cue based on position
  const currentCue = useMemo(() => {
    if (!subtitlesEnabled || cues.length === 0) return null;
    const positionSeconds = positionMillis / 1000;
    return getCurrentCue(cues, positionSeconds);
  }, [cues, positionMillis, subtitlesEnabled]);

  // Get current language label
  const currentLangLabel = useMemo(() => {
    const langInfo = LANGUAGE_CODES.find(l => l.code === selectedLanguage);
    return langInfo?.label || 'EN';
  }, [selectedLanguage]);

  // Actions
  const toggleSubtitles = useCallback(() => {
    setSubtitlesEnabled(prev => !prev);
  }, []);

  const selectLanguage = useCallback((lang: SubtitleLanguage) => {
    console.log(`[useSubtitleState] Selecting language: ${lang}`);
    setSelectedLanguage(lang);
    if (!subtitlesEnabled) {
      setSubtitlesEnabled(true);
    }
    // Hide selector
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => setShowLanguageSelector(false));
  }, [subtitlesEnabled, slideAnim]);

  const showLanguageSelectorFn = useCallback(() => {
    setShowLanguageSelector(true);
    Animated.timing(slideAnim, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [slideAnim]);

  const hideLanguageSelector = useCallback(() => {
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => setShowLanguageSelector(false));
  }, [slideAnim]);

  const toggleLanguageSelector = useCallback(() => {
    if (showLanguageSelector) {
      hideLanguageSelector();
    } else {
      showLanguageSelectorFn();
    }
  }, [showLanguageSelector, hideLanguageSelector, showLanguageSelectorFn]);

  return {
    subtitlesEnabled,
    selectedLanguage,
    showLanguageSelector,
    hasAnySubtitles,
    availableLanguages,
    currentCue,
    currentLangLabel,
    slideAnim,
    toggleSubtitles,
    selectLanguage,
    showLanguageSelectorFn,
    hideLanguageSelector,
    toggleLanguageSelector,
  };
}

