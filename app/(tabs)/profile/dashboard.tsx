import { StyleSheet } from 'react-native';
import { useTranslation } from '@/src/i18n';
import { View, Text } from '@/components/Themed';

export default function DashboardScreen() {
  const { t } = useTranslation();

  return (
    <View style={styles.container}>
      <Text style={styles.text}>{t('profile.dashboard')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontSize: 18,
  },
});

