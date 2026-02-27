import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Video, ResizeMode } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColor } from '@/components/Themed';
import { usePostStore } from '@/src/store/post-store';
import { useTranslation } from '@/src/i18n';

const { width } = Dimensions.get('window');

export default function VideoContentStep3Screen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const backgroundColor = useThemeColor({}, 'background');
  const { videoContentFormData } = usePostStore();
  const videoRef = useRef<Video>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const handleBack = () => router.back();

  const handlePublish = () => {
    router.push('/(tabs)/post/video-content/step4-publish' as any);
  };

  const getCategoryLabel = (categoryId: string) => {
    const categories: Record<string, string> = {
      career_tips: 'Career Tips',
      company_culture: 'Company Culture',
      industry_insights: 'Industry Insights',
      skills_showcase: 'Skills Showcase',
      day_in_life: 'Day in Life',
      interview_tips: 'Interview Tips',
      project_demo: 'Project Demo',
      other: 'Other',
    };
    return categories[categoryId] || categoryId;
  };

  return (
    <View style={[styles.container, { backgroundColor, paddingTop: insets.top }]}>
      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack}><Ionicons name="arrow-back" size={24} color="#333" /></TouchableOpacity>
          <Text style={styles.headerTitle}>{t('post.postVideoContent')}</Text>
          <View style={{ width: 24 }} />
        </View>

        <Text style={styles.stepTitle}>Step 3: Preview</Text>
        <Text style={styles.stepDescription}>Review your video before publishing.</Text>

        {/* Video Preview */}
        <View style={styles.videoContainer}>
          {videoContentFormData.videoUri ? (
            <Video
              ref={videoRef}
              source={{ uri: videoContentFormData.videoUri }}
              style={styles.video}
              resizeMode={ResizeMode.CONTAIN}
              useNativeControls
              isLooping
            />
          ) : (
            <View style={styles.noVideo}>
              <Ionicons name="videocam-off" size={48} color="#999" />
              <Text style={styles.noVideoText}>No video available</Text>
            </View>
          )}
        </View>

        {/* Video Details */}
        <View style={styles.detailsCard}>
          <Text style={styles.videoTitle}>{videoContentFormData.title || 'Untitled'}</Text>
          
          {videoContentFormData.category && (
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryBadgeText}>{getCategoryLabel(videoContentFormData.category)}</Text>
            </View>
          )}

          {videoContentFormData.description && (
            <Text style={styles.description}>{videoContentFormData.description}</Text>
          )}

          {videoContentFormData.tags && videoContentFormData.tags.length > 0 && (
            <View style={styles.tagsContainer}>
              {videoContentFormData.tags.map(tag => (
                <View key={tag} style={styles.tag}>
                  <Text style={styles.tagText}>#{tag}</Text>
                </View>
              ))}
            </View>
          )}

          {videoContentFormData.duration && (
            <View style={styles.metaRow}>
              <Ionicons name="time-outline" size={16} color="#666" />
              <Text style={styles.metaText}>{Math.round(videoContentFormData.duration)}s</Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Bottom Actions */}
      <View style={styles.bottomAction}>
        <TouchableOpacity style={styles.editButton} onPress={handleBack}>
          <Ionicons name="pencil" size={20} color="#0047AB" />
          <Text style={styles.editButtonText}>Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.publishButton} onPress={handlePublish}>
          <Text style={styles.publishButtonText}>Publish</Text>
          <Ionicons name="arrow-forward" size={20} color="#FFF" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1 },
  contentContainer: { padding: 20, paddingBottom: 100 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 },
  headerTitle: { fontSize: 18, fontWeight: '600', color: '#333' },
  stepTitle: { fontSize: 22, fontWeight: '700', color: '#333', marginBottom: 8 },
  stepDescription: { fontSize: 14, color: '#666', marginBottom: 20 },
  videoContainer: { width: '100%', aspectRatio: 9/16, borderRadius: 12, overflow: 'hidden', backgroundColor: '#000', marginBottom: 20 },
  video: { width: '100%', height: '100%' },
  noVideo: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  noVideoText: { color: '#999', marginTop: 8 },
  detailsCard: { backgroundColor: '#FFF', borderRadius: 12, padding: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 },
  videoTitle: { fontSize: 20, fontWeight: '700', color: '#333', marginBottom: 8 },
  categoryBadge: { alignSelf: 'flex-start', backgroundColor: '#E3F2FD', paddingVertical: 4, paddingHorizontal: 12, borderRadius: 12, marginBottom: 12 },
  categoryBadgeText: { fontSize: 12, color: '#1976D2', fontWeight: '600' },
  description: { fontSize: 14, color: '#666', lineHeight: 20, marginBottom: 12 },
  tagsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  tag: { backgroundColor: '#F5F5F5', paddingVertical: 4, paddingHorizontal: 10, borderRadius: 12 },
  tagText: { fontSize: 13, color: '#666' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { fontSize: 13, color: '#666' },
  bottomAction: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', gap: 12, padding: 20, backgroundColor: '#FFF', borderTopWidth: 1, borderTopColor: '#E0E0E0' },
  editButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#FFF', paddingVertical: 16, borderRadius: 8, borderWidth: 1, borderColor: '#0047AB' },
  editButtonText: { color: '#0047AB', fontSize: 16, fontWeight: '600' },
  publishButton: { flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#0047AB', paddingVertical: 16, borderRadius: 8 },
  publishButtonText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
});

