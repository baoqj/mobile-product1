import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useThemeStore, ThemeMode } from '@/src/store/theme-store';
import { useTranslation } from '@/src/i18n';
import { useThemeColor } from '@/components/Themed';

export default function ThemeModeScreen() {
  const { mode, setThemeMode } = useThemeStore();
  const { t } = useTranslation();

  // Theme colors
  const backgroundColor = useThemeColor({}, 'cardAlt');
  const cardColor = useThemeColor({}, 'card');
  const textColor = useThemeColor({}, 'text');
  const borderColor = useThemeColor({}, 'border');
  const primaryColor = useThemeColor({}, 'primary');

  const options: { key: ThemeMode; label: string }[] = [
    { key: 'auto', label: t('theme.option.auto') },
    { key: 'light', label: t('theme.option.light') },
    { key: 'dark', label: t('theme.option.dark') },
  ];

  return (
    <View style={[styles.container, { backgroundColor }]}>
      {options.map((opt) => {
        const selected = opt.key === mode;
        return (
          <TouchableOpacity
            key={opt.key}
            style={[
              styles.option,
              { backgroundColor: cardColor },
              selected && { borderColor: primaryColor, borderWidth: 1 },
            ]}
            activeOpacity={0.7}
            onPress={() => setThemeMode(opt.key)}
          >
            <View style={[styles.radioOuter, { borderColor: selected ? primaryColor : borderColor }]}>
              {selected && <View style={[styles.radioInner, { backgroundColor: primaryColor }]} />}
            </View>
            <Text style={[styles.optionLabel, { color: textColor }]}>{opt.label}</Text>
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
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 12,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  optionLabel: {
    fontSize: 16,
  },
});

