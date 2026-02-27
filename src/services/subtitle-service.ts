/**
 * Subtitle Service
 * Handles fetching and parsing VTT subtitle files
 * 从 manifest.json 读取字幕信息，支持正确的语言代码（如 zh-Hans）
 */

// Supported subtitle languages (display codes)
export type SubtitleLanguage = 'en' | 'fr' | 'es' | 'zh';

export const SUBTITLE_LANGUAGES: { code: SubtitleLanguage; name: string; flag: string }[] = [
  { code: 'en', name: 'English', flag: '🇬🇧' },
  { code: 'fr', name: 'Français', flag: '🇫🇷' },
  { code: 'es', name: 'Español', flag: '🇪🇸' },
  { code: 'zh', name: '中文', flag: '🇨🇳' },
];

// Subtitle cue structure
export interface SubtitleCue {
  id: string;
  startTime: number; // in seconds
  endTime: number; // in seconds
  text: string;
}

// Subtitle track from manifest.json
export interface SubtitleTrack {
  lang: string;  // e.g., 'en', 'fr', 'es', 'zh-Hans'
  label: string;
  format: string;
  url: string;
}

// Subtitle manifest structure
export interface SubtitleManifest {
  videoId: string;
  default: string;  // 视频原语种
  tracks: SubtitleTrack[];
  updatedAt: string;
}

// R2 public base URL
const R2_PUBLIC_BASE = 'https://pub-7fc266b98e2e4a48a6b002be81c86539.r2.dev';

/**
 * Get manifest URL for a video
 */
export function getManifestUrl(category: string, videoId: string): string {
  return `${R2_PUBLIC_BASE}/${category}/subtitle/${videoId}/manifest.json`;
}

/**
 * Fetch subtitle manifest for a video
 * Returns null if manifest doesn't exist
 */
export async function fetchSubtitleManifest(
  category: string,
  videoId: string
): Promise<SubtitleManifest | null> {
  try {
    const url = getManifestUrl(category, videoId);
    console.log(`[Subtitle] Fetching manifest: ${url}`);

    const response = await fetch(url);
    if (!response.ok) {
      console.log(`[Subtitle] Manifest not found: ${url}`);
      return null;
    }

    const manifest = await response.json() as SubtitleManifest;
    console.log(`[Subtitle] Manifest loaded: default=${manifest.default}, tracks=${manifest.tracks.length}`);
    return manifest;
  } catch (error) {
    console.error(`[Subtitle] Error fetching manifest:`, error);
    return null;
  }
}

/**
 * Normalize language code for display (zh-Hans -> zh)
 */
export function normalizeLanguageForDisplay(lang: string): SubtitleLanguage {
  if (lang.startsWith('zh')) return 'zh';
  if (lang === 'en' || lang === 'fr' || lang === 'es') return lang;
  return 'en'; // default
}

/**
 * Get subtitle URL for a video (legacy, use manifest instead)
 */
export function getSubtitleUrl(
  category: string,
  videoId: string,
  language: SubtitleLanguage
): string {
  // Map display language to file language code
  const langMap: Record<SubtitleLanguage, string> = {
    'en': 'en',
    'fr': 'fr',
    'es': 'es',
    'zh': 'zh-Hans',  // 中文使用 zh-Hans
  };
  const fileLang = langMap[language] || language;
  return `${R2_PUBLIC_BASE}/${category}/subtitle/${videoId}/${videoId}_${fileLang}.vtt`;
}

/**
 * Parse VTT timestamp to seconds
 */
function parseVTTTimestamp(timestamp: string): number {
  const parts = timestamp.trim().split(':');
  if (parts.length === 3) {
    // HH:MM:SS.mmm
    const [hours, minutes, secondsAndMs] = parts;
    const [seconds, ms] = secondsAndMs.split('.');
    return (
      parseInt(hours, 10) * 3600 +
      parseInt(minutes, 10) * 60 +
      parseInt(seconds, 10) +
      (ms ? parseInt(ms, 10) / 1000 : 0)
    );
  } else if (parts.length === 2) {
    // MM:SS.mmm
    const [minutes, secondsAndMs] = parts;
    const [seconds, ms] = secondsAndMs.split('.');
    return (
      parseInt(minutes, 10) * 60 +
      parseInt(seconds, 10) +
      (ms ? parseInt(ms, 10) / 1000 : 0)
    );
  }
  return 0;
}

/**
 * Parse VTT content into cues
 */
export function parseVTT(vttContent: string): SubtitleCue[] {
  const cues: SubtitleCue[] = [];
  const lines = vttContent.split('\n');
  
  let i = 0;
  // Skip WEBVTT header
  while (i < lines.length && !lines[i].includes('-->')) {
    i++;
  }

  while (i < lines.length) {
    const line = lines[i].trim();
    
    // Look for timestamp line (contains -->)
    if (line.includes('-->')) {
      const [startStr, endStr] = line.split('-->').map(s => s.trim());
      const startTime = parseVTTTimestamp(startStr);
      const endTime = parseVTTTimestamp(endStr);
      
      // Collect text lines until empty line or next timestamp
      const textLines: string[] = [];
      i++;
      while (i < lines.length && lines[i].trim() !== '' && !lines[i].includes('-->')) {
        textLines.push(lines[i].trim());
        i++;
      }
      
      if (textLines.length > 0) {
        cues.push({
          id: `cue-${cues.length}`,
          startTime,
          endTime,
          text: textLines.join('\n'),
        });
      }
    } else {
      i++;
    }
  }

  return cues;
}

/**
 * Fetch and parse subtitles from a URL
 */
export async function fetchSubtitlesFromUrl(url: string): Promise<SubtitleCue[]> {
  try {
    console.log(`[Subtitle] Fetching: ${url}`);

    const response = await fetch(url);
    if (!response.ok) {
      console.log(`[Subtitle] Not found: ${url}`);
      return [];
    }

    const vttContent = await response.text();
    const cues = parseVTT(vttContent);
    console.log(`[Subtitle] Parsed ${cues.length} cues`);

    return cues;
  } catch (error) {
    console.error(`[Subtitle] Error fetching subtitles:`, error);
    return [];
  }
}

/**
 * Fetch and parse subtitles for a video (legacy, prefer using manifest)
 */
export async function fetchSubtitles(
  category: string,
  videoId: string,
  language: SubtitleLanguage
): Promise<SubtitleCue[]> {
  const url = getSubtitleUrl(category, videoId, language);
  return fetchSubtitlesFromUrl(url);
}

/**
 * Get current subtitle cue based on playback position
 */
export function getCurrentCue(
  cues: SubtitleCue[],
  positionSeconds: number
): SubtitleCue | null {
  for (const cue of cues) {
    if (positionSeconds >= cue.startTime && positionSeconds <= cue.endTime) {
      return cue;
    }
  }
  return null;
}

/**
 * Map app language to subtitle language
 */
export function mapAppLanguageToSubtitle(appLanguage: string): SubtitleLanguage {
  const langMap: Record<string, SubtitleLanguage> = {
    'en': 'en',
    'fr': 'fr',
    'es': 'es',
    'zh': 'zh',
    'zh-Hans': 'zh',
    'zh-Hant': 'zh',
  };
  return langMap[appLanguage] || 'en';
}

