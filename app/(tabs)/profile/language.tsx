import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useLocaleStore, Language } from '@/src/store/locale-store';
import { useThemeColor } from '@/components/Themed';

const LANGUAGE_LABELS: Record<Language, string> = {
  en: 'English',
  fr: 'Français',
  es: 'Español',
  zh: '中文',
};

export default function LanguageScreen() {
  const { language, setLanguage } = useLocaleStore();

  // Theme colors
  const backgroundColor = useThemeColor({}, 'cardAlt');
  const cardColor = useThemeColor({}, 'card');
  const textColor = useThemeColor({}, 'text');
  const primaryColor = useThemeColor({}, 'primary');

  const options: Language[] = ['en', 'fr', 'es', 'zh'];

  return (
    <View style={[styles.container, { backgroundColor }]}>
      {options.map((code) => {
        const selected = code === language;
        return (
          <TouchableOpacity
            key={code}
            style={[
              styles.option,
              { backgroundColor: cardColor },
              selected && { borderColor: primaryColor, borderWidth: 1 },
            ]}
            activeOpacity={0.7}
            onPress={() => setLanguage(code)}
          >
            <Text style={[styles.optionLabel, { color: textColor }]}>{LANGUAGE_LABELS[code]}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  option: {
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 12,
  },
  optionLabel: {
    fontSize: 16,
  },
});

