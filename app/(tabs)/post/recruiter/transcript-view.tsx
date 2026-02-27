import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Share,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useThemeColor } from '@/components/Themed';
import { Ionicons } from '@expo/vector-icons';

/**
 * Transcript View Page
 * Displays the full transcription text from video
 */
export default function TranscriptView() {
  const router = useRouter();
  const params = useLocalSearchParams();
  
  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const tintColor = useThemeColor({}, 'tint');
  const borderColor = useThemeColor({}, 'border');

  // Get transcript from params
  const transcript = params.transcript as string || '';
  const language = params.language as string || 'Unknown';
  const confidence = params.confidence ? parseFloat(params.confidence as string) : 0;
  const duration = params.duration ? parseFloat(params.duration as string) : 0;

  const handleShare = async () => {
    try {
      await Share.share({
        message: transcript,
        title: 'Video Transcript',
      });
    } catch (error) {
      console.error('Failed to share transcript:', error);
    }
  };

  const handleCopy = () => {
    // TODO: Implement copy to clipboard
    console.log('Copy to clipboard');
  };

  return (
    <View style={[styles.container, { backgroundColor }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: borderColor }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={tintColor} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: textColor }]}>Transcript</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={handleShare} style={styles.iconButton}>
            <Ionicons name="share-outline" size={24} color={tintColor} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Metadata */}
      <View style={[styles.metadata, { borderBottomColor: borderColor }]}>
        <View style={styles.metadataRow}>
          <Text style={[styles.metadataLabel, { color: textColor }]}>Language:</Text>
          <Text style={[styles.metadataValue, { color: tintColor }]}>{language.toUpperCase()}</Text>
        </View>
        <View style={styles.metadataRow}>
          <Text style={[styles.metadataLabel, { color: textColor }]}>Confidence:</Text>
          <Text style={[styles.metadataValue, { color: tintColor }]}>
            {(confidence * 100).toFixed(1)}%
          </Text>
        </View>
        <View style={styles.metadataRow}>
          <Text style={[styles.metadataLabel, { color: textColor }]}>Duration:</Text>
          <Text style={[styles.metadataValue, { color: tintColor }]}>
            {Math.floor(duration / 60)}:{(duration % 60).toFixed(0).padStart(2, '0')}
          </Text>
        </View>
        <View style={styles.metadataRow}>
          <Text style={[styles.metadataLabel, { color: textColor }]}>Length:</Text>
          <Text style={[styles.metadataValue, { color: tintColor }]}>
            {transcript.length} characters
          </Text>
        </View>
      </View>

      {/* Transcript Content */}
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {transcript ? (
          <Text style={[styles.transcriptText, { color: textColor }]}>
            {transcript}
          </Text>
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="document-text-outline" size={64} color={borderColor} />
            <Text style={[styles.emptyText, { color: borderColor }]}>
              No transcript available
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingTop: 50,
    borderBottomWidth: 1,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 16,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconButton: {
    padding: 8,
  },
  metadata: {
    padding: 16,
    borderBottomWidth: 1,
    gap: 8,
  },
  metadataRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metadataLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  metadataValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  transcriptText: {
    fontSize: 16,
    lineHeight: 24,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
  },
  emptyText: {
    fontSize: 16,
    marginTop: 16,
  },
});

