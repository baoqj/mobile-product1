import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput,
  Alert, ActivityIndicator, Image, Dimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { Video, ResizeMode } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { useThemeStore } from '@/src/store/theme-store';
import { useAuthStore } from '@/src/store/auth-store';
import { useTranslation } from '@/src/i18n';
import Colors from '@/constants/Colors';
import { API_BASE_URL } from '@/src/config/api';
import { JDGenAPI } from '@/src/services/api';

const { width } = Dimensions.get('window');

interface SkillData {
  id: string;
  title: string;
  description?: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  aspectRatio?: number;
  duration?: number;
  tags?: string[];
  skillCategory?: string;
  skillLevel?: string;
  workPreference?: string;
  location?: string;
  viewsCount?: number;
  likesCount?: number;
}

export default function EditSkillsScreen() {
  const { skillId } = useLocalSearchParams<{ skillId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { isDark } = useThemeStore();
  const colors = isDark ? Colors.dark : Colors.light;
  const { sessionToken } = useAuthStore();
  const videoRef = useRef<Video>(null);
  
  const [skill, setSkill] = useState<SkillData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  
  // Editable fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState('');
  const [skillCategory, setSkillCategory] = useState('');
  const [skillLevel, setSkillLevel] = useState('');
  const [workPreference, setWorkPreference] = useState('');
  const [location, setLocation] = useState('');
  
  // Video replacement
  const [newVideoUri, setNewVideoUri] = useState<string | null>(null);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Fetch skill data
  useEffect(() => {
    const fetchSkill = async () => {
      try {
        console.log('📥 [EDIT-SKILLS] Fetching skill:', skillId);
        const url = `${API_BASE_URL}/api/v1/feed/${skillId}`;
        const response = await fetch(url);
        if (response.ok) {
          const result = await response.json();
          const data = result.data || result;
          console.log('📥 [EDIT-SKILLS] Got skill data:', data?.title);
          setSkill(data);
          // Initialize form fields
          setTitle(data.title || '');
          setDescription(data.description || '');
          setTags(data.tags || []);
          setSkillCategory(data.skillCategory || data.metadata?.skillCategory || '');
          setSkillLevel(data.skillLevel || data.metadata?.skillLevel || '');
          setWorkPreference(data.workPreference || data.metadata?.workPreference || '');
          setLocation(data.location || data.metadata?.location || '');
        } else {
          console.error('📥 [EDIT-SKILLS] Failed to fetch skill:', response.status);
          Alert.alert('Error', 'Failed to load skill data');
        }
      } catch (error) {
        console.error('Error fetching skill:', error);
        Alert.alert('Error', 'Failed to load skill data');
      } finally {
        setLoading(false);
      }
    };
    if (skillId) fetchSkill();
  }, [skillId]);

  useFocusEffect(
    useCallback(() => {
      return () => {
        videoRef.current?.pauseAsync();
        setIsPlaying(false);
      };
    }, [])
  );

  const handleAddTag = () => {
    if (newTag.trim() && !tags.includes(newTag.trim())) {
      setTags([...tags, newTag.trim()]);
      setNewTag('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const handlePickVideo = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Videos,
        allowsEditing: true,
        quality: 1,
      });
      if (!result.canceled && result.assets[0]) {
        setNewVideoUri(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Error picking video:', error);
      Alert.alert('Error', 'Failed to pick video');
    }
  };

  const handleRecordVideo = async () => {
    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Videos,
        allowsEditing: true,
        quality: 1,
        videoMaxDuration: 120,
      });
      if (!result.canceled && result.assets[0]) {
        setNewVideoUri(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Error recording video:', error);
      Alert.alert('Error', 'Failed to record video');
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Error', 'Title is required');
      return;
    }
    setSaving(true);
    try {
      let videoUrl = skill?.videoUrl;
      let thumbnailUrl = skill?.thumbnailUrl;

      // Upload new video if selected
      if (newVideoUri) {
        setUploadingVideo(true);
        const uploadResult = await JDGenAPI.uploadVideoWithProgress(
          newVideoUri,
          (p) => setUploadProgress(p),
          () => {}
        );
        if (uploadResult.success && uploadResult.videoUrl) {
          videoUrl = uploadResult.videoUrl;
          thumbnailUrl = uploadResult.thumbnailUrl;
        }
        setUploadingVideo(false);
      }

      // Update feed via API
      const url = `${API_BASE_URL}/api/v1/feed/${skillId}`;
      const response = await fetch(url, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(sessionToken && { 'Authorization': `Bearer ${sessionToken}` }),
        },
        body: JSON.stringify({
          title,
          description,
          tags,
          skillCategory,
          skillLevel,
          workPreference,
          location,
          videoUrl,
          thumbnailUrl,
        }),
      });

      if (response.ok) {
        console.log('✅ [EDIT-SKILLS] Skill updated successfully');
        Alert.alert('Success', 'Skill updated successfully', [
          { text: 'OK', onPress: () => router.back() }
        ]);
      } else {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update');
      }
    } catch (error: any) {
      console.error('❌ [EDIT-SKILLS] Save failed:', error);
      Alert.alert('Error', error.message || 'Failed to save changes');
    } finally {
      setSaving(false);
      setUploadingVideo(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      t('skill.deleteConfirm'),
      t('skill.deleteConfirmMessage'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: confirmDelete
        },
      ]
    );
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      const url = `${API_BASE_URL}/api/v1/feed/${skillId}`;
      const response = await fetch(url, {
        method: 'DELETE',
        headers: {
          ...(sessionToken && { 'Authorization': `Bearer ${sessionToken}` }),
        },
      });

      if (response.ok) {
        console.log('✅ [EDIT-SKILLS] Skill deleted successfully');
        Alert.alert('Success', 'Skill deleted successfully', [
          { text: 'OK', onPress: () => router.back() }
        ]);
      } else {
        const error = await response.json();
        throw new Error(error.error || 'Failed to delete');
      }
    } catch (error: any) {
      console.error('❌ [EDIT-SKILLS] Delete failed:', error);
      Alert.alert('Error', error.message || 'Failed to delete skill');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.tint} />
      </View>
    );
  }

  if (!skill) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.text }}>Skill not found</Text>
      </View>
    );
  }

  const videoSource = newVideoUri || skill.videoUrl;
  const aspectRatio = skill.aspectRatio || 0.5625;
  const videoHeight = Math.min(width * 0.6 * (1 / aspectRatio), 300);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>{t('skill.skillEditor')}</Text>
        <TouchableOpacity onPress={handleDelete} style={styles.deleteBtn} disabled={deleting}>
          {deleting ? (
            <ActivityIndicator size="small" color="#F44336" />
          ) : (
            <Ionicons name="trash-outline" size={24} color="#F44336" />
          )}
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Video Preview */}
        <View style={[styles.videoSection, { height: videoHeight }]}>
          {videoSource ? (
            <Video
              ref={videoRef}
              source={{ uri: videoSource }}
              style={styles.video}
              resizeMode={ResizeMode.CONTAIN}
              shouldPlay={isPlaying}
              isLooping
              posterSource={{ uri: skill.thumbnailUrl }}
              usePoster={!newVideoUri}
            />
          ) : (
            <View style={[styles.noVideo, { backgroundColor: colors.cardAlt }]}>
              <Ionicons name="videocam-off" size={48} color={colors.mutedText} />
            </View>
          )}
          <TouchableOpacity style={styles.playOverlay} onPress={() => setIsPlaying(!isPlaying)}>
            {!isPlaying && <Ionicons name="play-circle" size={48} color="rgba(255,255,255,0.9)" />}
          </TouchableOpacity>
        </View>

        {/* Video Actions */}
        <View style={styles.videoActions}>
          <TouchableOpacity style={[styles.videoActionBtn, { backgroundColor: colors.tint }]} onPress={handleRecordVideo}>
            <Ionicons name="videocam" size={18} color="#fff" />
            <Text style={styles.videoActionText}>{t('skill.recordVideo')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.videoActionBtn, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 }]} onPress={handlePickVideo}>
            <Ionicons name="cloud-upload" size={18} color={colors.text} />
            <Text style={[styles.videoActionText, { color: colors.text }]}>{t('skill.uploadVideo')}</Text>
          </TouchableOpacity>
        </View>
        {newVideoUri && (
          <Text style={[styles.newVideoIndicator, { color: colors.tint }]}>✓ {t('skill.newVideoSelected')}</Text>
        )}

        {/* Title */}
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: colors.text }]}>{t('skill.skillTitle')} *</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
            value={title}
            onChangeText={setTitle}
            placeholder="Enter title"
            placeholderTextColor={colors.mutedText}
            maxLength={100}
          />
        </View>

        {/* Description */}
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: colors.text }]}>{t('skill.skillDescription')}</Text>
          <TextInput
            style={[styles.input, styles.textArea, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
            value={description}
            onChangeText={setDescription}
            placeholder="Describe your skills..."
            placeholderTextColor={colors.mutedText}
            multiline
            numberOfLines={4}
            maxLength={500}
          />
        </View>

        {/* Skill Category */}
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: colors.text }]}>{t('skill.skillCategory')}</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
            value={skillCategory}
            onChangeText={setSkillCategory}
            placeholder="e.g. Software Development, Marketing"
            placeholderTextColor={colors.mutedText}
          />
        </View>

        {/* Tags */}
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: colors.text }]}>{t('skill.tags')}</Text>
          <View style={styles.tagsContainer}>
            {tags.map((tag, index) => (
              <View key={index} style={[styles.tag, { backgroundColor: colors.tint + '20' }]}>
                <Text style={[styles.tagText, { color: colors.tint }]}>{tag}</Text>
                <TouchableOpacity onPress={() => handleRemoveTag(tag)}>
                  <Ionicons name="close-circle" size={16} color={colors.tint} />
                </TouchableOpacity>
              </View>
            ))}
          </View>
          <View style={styles.addTagRow}>
            <TextInput
              style={[styles.input, styles.tagInput, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
              value={newTag}
              onChangeText={setNewTag}
              placeholder="Add tag..."
              placeholderTextColor={colors.mutedText}
              onSubmitEditing={handleAddTag}
            />
            <TouchableOpacity style={[styles.addTagBtn, { backgroundColor: colors.tint }]} onPress={handleAddTag}>
              <Ionicons name="add" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Location */}
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: colors.text }]}>{t('skill.location')}</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
            value={location}
            onChangeText={setLocation}
            placeholder="e.g. Toronto, Canada"
            placeholderTextColor={colors.mutedText}
          />
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Bottom Actions */}
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 16, backgroundColor: isDark ? 'rgba(0,0,0,0.95)' : 'rgba(255,255,255,0.95)' }]}>
        {uploadingVideo ? (
          <View style={styles.uploadProgress}>
            <ActivityIndicator size="small" color={colors.tint} />
            <Text style={[styles.uploadProgressText, { color: colors.text }]}>Uploading... {Math.round(uploadProgress * 100)}%</Text>
          </View>
        ) : (
          <TouchableOpacity
            style={[styles.saveButton, { backgroundColor: colors.tint }]}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <>
                <Ionicons name="checkmark" size={20} color="#fff" />
                <Text style={styles.saveButtonText}>{t('skill.saveChanges')}</Text>
              </>
            )}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  backBtn: { padding: 8 },
  deleteBtn: { padding: 8 },
  headerTitle: { fontSize: 18, fontWeight: '600' },
  content: { flex: 1, paddingHorizontal: 16 },
  videoSection: {
    width: '100%',
    backgroundColor: '#000',
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 12,
  },
  video: { flex: 1 },
  noVideo: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  playOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoActions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  videoActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 10,
  },
  videoActionText: { color: '#fff', fontWeight: '600' },
  newVideoIndicator: { textAlign: 'center', marginBottom: 16, fontWeight: '500' },
  inputGroup: { marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '600', marginBottom: 8 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  textArea: { minHeight: 100, textAlignVertical: 'top' },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
  },
  tagText: { fontSize: 13 },
  addTagRow: { flexDirection: 'row', gap: 8 },
  tagInput: { flex: 1 },
  addTagBtn: {
    width: 44,
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
  },
  saveButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  uploadProgress: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 14,
  },
  uploadProgressText: { fontSize: 14 },
});

