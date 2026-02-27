const tintColorLight = '#0047AB';
const tintColorDark = '#4D9FFF';

// Deep ocean gradient colors for dark mode (from shallow to deep sea)
const deepOceanGradient = {
  top: '#0A1628',      // Shallow sea - lighter deep blue
  middle: '#061020',   // Mid ocean - darker blue
  bottom: '#030810',   // Deep sea - darkest blue/near black
};

// Card colors for dark mode with ocean theme
const oceanCardColors = {
  primary: '#0D1F35',   // Card background - deep ocean blue
  secondary: '#0A1829', // Card alt background - slightly darker
};

export default {
  light: {
    text: '#111111',
    background: '#FFFFFF',
    tint: tintColorLight,
    tabIconDefault: '#9E9E9E',
    tabIconSelected: tintColorLight,
    card: '#FFFFFF',
    cardAlt: '#F5F5F5',
    border: '#E0E0E0',
    mutedText: '#666666',
    destructive: '#FF3B30',

    // Additional colors for inputs and UI elements
    textSecondary: '#666666',
    textTertiary: '#9E9E9E',
    placeholder: '#9E9E9E',
    inputBackground: '#FFFFFF',
    inputBorder: '#E0E0E0',
    primary: '#0047AB',

    // Gradient colors (same as background for light mode)
    gradientTop: '#FFFFFF',
    gradientMiddle: '#FFFFFF',
    gradientBottom: '#FFFFFF',
  },
  dark: {
    text: '#FFFFFF',
    background: deepOceanGradient.top,  // Use gradient top as fallback
    tint: tintColorDark,
    tabIconDefault: '#9E9E9E',
    tabIconSelected: tintColorDark,
    card: oceanCardColors.primary,
    cardAlt: oceanCardColors.secondary,
    border: '#1A3050',  // Ocean-themed border
    mutedText: '#A0B4CC',  // Slightly blue-tinted muted text
    destructive: '#FF453A',

    // Additional colors for inputs and UI elements
    textSecondary: '#A0B4CC',
    textTertiary: '#6080A0',
    placeholder: '#506880',
    inputBackground: '#0D1F35',
    inputBorder: '#1A3050',
    primary: '#4D9FFF',

    // Gradient colors for deep ocean effect
    gradientTop: deepOceanGradient.top,
    gradientMiddle: deepOceanGradient.middle,
    gradientBottom: deepOceanGradient.bottom,
  },
};
