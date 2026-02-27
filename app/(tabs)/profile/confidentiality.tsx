import React, { useMemo } from 'react';
import { StyleSheet, ScrollView, View, Text } from 'react-native';
import { useThemeColor } from '@/components/Themed';
import { AppHeader } from '@/components/AppHeader';
import { confidentialityContent } from '@/constants/legal/confidentiality-content';
import { useLocaleStore } from '@/src/store/locale-store';

export default function ConfidentialityScreen() {
  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'mutedText');
  const { language } = useLocaleStore();

  // Get content based on current language
  const content = useMemo(() => {
    const langKey = language === 'zh' ? 'zh-CN' : language;
    return confidentialityContent[langKey as keyof typeof confidentialityContent] || confidentialityContent.en;
  }, [language]);

  return (
    <View style={[styles.container, { backgroundColor }]}>
      {/* <AppHeader /> */}

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <Text style={[styles.title, { color: textColor }]}>{content.title}</Text>
        <Text style={[styles.lastUpdated, { color: mutedColor }]}>{content.lastUpdated}</Text>

        {content.sections.map((section, index) => (
          <View key={index} style={styles.section}>
            <Text style={[styles.sectionTitle, { color: textColor }]}>{section.title}</Text>
            <Text style={[styles.sectionContent, { color: textColor }]}>{section.content}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
    paddingBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 8,
  },
  lastUpdated: {
    fontSize: 14,
    marginBottom: 32,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  sectionContent: {
    fontSize: 15,
    lineHeight: 24,
  },
});

