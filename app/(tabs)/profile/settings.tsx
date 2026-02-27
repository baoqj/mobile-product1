import React, { useEffect } from 'react';
import { StyleSheet, ScrollView, TouchableOpacity, Switch, Platform, View as RNView } from 'react-native';
import { useTranslation } from '@/src/i18n';
import { View, Text, useThemeColor } from '@/components/Themed';
import { useUserProfileStore } from '@/src/store/user-profile-store';
import { useSettingsStore } from '@/src/store/settings-store';

export default function SettingsScreen() {
  const { t } = useTranslation();
  const { notifications, updateNotificationSettings, loadFromStorage } = useUserProfileStore();
  const { blurEffectEnabled, setBlurEffectEnabled, loadSettings } = useSettingsStore();

  const backgroundColor = useThemeColor({}, 'background');
  const cardColor = useThemeColor({}, 'card');
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'textSecondary');
  const borderColor = useThemeColor({}, 'border');
  const primaryColor = '#007AFF';

  useEffect(() => {
    loadFromStorage();
    loadSettings();
  }, []);

  const handleToggle = async (key: keyof typeof notifications, value: boolean) => {
    await updateNotificationSettings({ [key]: value });
  };

  const handleVideoAutoPlayChange = async (value: 'never' | 'wifi' | 'always') => {
    await updateNotificationSettings({ videoAutoPlay: value });
  };

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Section 1: Visual Effects */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: textColor }]}>
            {t('settings.visualEffects')}
          </Text>

          <RNView style={[styles.row, { backgroundColor: cardColor, borderBottomColor: borderColor }]}>
            <RNView style={styles.rowContent}>
              <Text style={[styles.rowLabel, { color: textColor }]}>{t('settings.blurEffect')}</Text>
              <Text style={[styles.rowDescription, { color: mutedColor }]}>
                {t('settings.blurEffectDescription')}
              </Text>
            </RNView>
            <Switch
              value={blurEffectEnabled}
              onValueChange={setBlurEffectEnabled}
              trackColor={{ false: '#767577', true: primaryColor }}
              thumbColor={Platform.OS === 'ios' ? undefined : blurEffectEnabled ? primaryColor : '#f4f3f4'}
              ios_backgroundColor="#3e3e3e"
            />
          </RNView>
        </View>

        {/* Section 2: Notifications */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: textColor }]}>
            {t('settings.notifications')}
          </Text>

          <SwitchRow
            label={t('settings.email')}
            value={notifications.allowEmail}
            onValueChange={(value) => handleToggle('allowEmail', value)}
            cardColor={cardColor}
            textColor={textColor}
            borderColor={borderColor}
            primaryColor={primaryColor}
          />

          <SwitchRow
            label={t('settings.notifyProfileViews')}
            value={notifications.notifyProfileViews}
            onValueChange={(value) => handleToggle('notifyProfileViews', value)}
            cardColor={cardColor}
            textColor={textColor}
            borderColor={borderColor}
            primaryColor={primaryColor}
          />

          <SwitchRow
            label={t('settings.notifyNewJobs')}
            value={notifications.notifyNewJobs}
            onValueChange={(value) => handleToggle('notifyNewJobs', value)}
            cardColor={cardColor}
            textColor={textColor}
            borderColor={borderColor}
            primaryColor={primaryColor}
          />

          <SwitchRow
            label={t('settings.savedApplied')}
            value={notifications.notifySavedApplied}
            onValueChange={(value) => handleToggle('notifySavedApplied', value)}
            cardColor={cardColor}
            textColor={textColor}
            borderColor={borderColor}
            primaryColor={primaryColor}
          />
        </View>

        {/* Section 3: Auto-play videos */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: textColor }]}>
            {t('settings.autoPlayVideos')}
          </Text>

          <RadioRow
            label={t('settings.neverAutoPlay')}
            selected={notifications.videoAutoPlay === 'never'}
            onPress={() => handleVideoAutoPlayChange('never')}
            cardColor={cardColor}
            textColor={textColor}
            borderColor={borderColor}
            primaryColor={primaryColor}
          />

          <RadioRow
            label={t('settings.wifiOnly')}
            selected={notifications.videoAutoPlay === 'wifi'}
            onPress={() => handleVideoAutoPlayChange('wifi')}
            cardColor={cardColor}
            textColor={textColor}
            borderColor={borderColor}
            primaryColor={primaryColor}
          />

          <RadioRow
            label={t('settings.mobileAndWifi')}
            selected={notifications.videoAutoPlay === 'always'}
            onPress={() => handleVideoAutoPlayChange('always')}
            cardColor={cardColor}
            textColor={textColor}
            borderColor={borderColor}
            primaryColor={primaryColor}
          />
        </View>

        {/* Bottom spacing */}
        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

interface SwitchRowProps {
  label: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  cardColor: string;
  textColor: string;
  borderColor: string;
  primaryColor: string;
}

function SwitchRow({ label, value, onValueChange, cardColor, textColor, borderColor, primaryColor }: SwitchRowProps) {
  return (
    <RNView style={[styles.row, { backgroundColor: cardColor, borderBottomColor: borderColor }]}>
      <RNView style={styles.switchRowContent}>
        <Text style={[styles.rowLabel, { color: textColor }]}>{label}</Text>
      </RNView>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: '#767577', true: primaryColor }}
        thumbColor={Platform.OS === 'ios' ? undefined : value ? primaryColor : '#f4f3f4'}
        ios_backgroundColor="#3e3e3e"
      />
    </RNView>
  );
}

interface RadioRowProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  cardColor: string;
  textColor: string;
  borderColor: string;
  primaryColor: string;
}

function RadioRow({ label, selected, onPress, cardColor, textColor, borderColor, primaryColor }: RadioRowProps) {
  return (
    <TouchableOpacity
      style={[styles.row, { backgroundColor: cardColor, borderBottomColor: borderColor }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Text style={[styles.rowLabel, { color: textColor }]}>{label}</Text>
      <RNView style={[styles.radioOuter, { borderColor: selected ? primaryColor : borderColor }]}>
        {selected && <RNView style={[styles.radioInner, { backgroundColor: primaryColor }]} />}
      </RNView>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  section: {
    marginTop: 24,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    marginBottom: 8,
    borderRadius: 8,
  },
  rowContent: {
    flex: 1,
    marginRight: 12,
  },
  switchRowContent: {
    flex: 1,
    marginRight: 16,
    paddingRight: 8,
  },
  rowLabel: {
    fontSize: 15,
    flexShrink: 1,
  },
  rowDescription: {
    fontSize: 12,
    marginTop: 4,
  },
  radioOuter: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
});

