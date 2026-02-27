import { useColorScheme as useSystemColorScheme } from 'react-native';
import { useThemeStore } from '@/src/store/theme-store';

// Returns the effective color scheme for the app, taking into account
// the user's theme preference (auto / light / dark).
export function useColorScheme() {
  const systemScheme = useSystemColorScheme();
  const mode = useThemeStore((state) => state.mode);

  if (mode === 'auto') {
    return systemScheme;
  }

  return mode;
}
