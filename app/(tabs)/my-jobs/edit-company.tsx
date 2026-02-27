/**
 * Edit My Company Video Page (within My Offers tab)
 * Allows editing all fields of a My Company video
 * Navigation stays within my-jobs tab scope
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  TextInput,
  Image,
  Alert,
  Dimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Video, ResizeMode } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeStore } from '@/src/store/theme-store';
import { useAuthStore } from '@/src/store/auth-store';
import { useTranslation } from '@/src/i18n';
import Colors from '@/constants/Colors';
import { API_BASE_URL } from '@/src/config/api';

const { width } = Dimensions.get('window');

interface CompanyVideoData {
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  thumbnailUrl: string;
  tags: string[];
  aspectRatio: number;
  companyName?: string;
  companyLogo?: string;
  industry?: string;
  companySize?: string;
  companyWebsite?: string;
  location?: string;
  metadata?: {
    companyName?: string;
    industry?: string;
    location?: string;
    companySize?: string;
    companyWebsite?: string;
  };
}

export default function EditCompanyScreen() {
  const { videoId } = useLocalSearchParams<{ videoId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { isDark } = useThemeStore();
  const { sessionToken } = useAuthStore();
  const colors = isDark ? Colors.dark : Colors.light;
  const videoRef = useRef<Video>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [videoData, setVideoData] = useState<CompanyVideoData | null>(null);

  // Editable fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('');
  const [companySize, setCompanySize] = useState('');
  const [companyWebsite, setCompanyWebsite] = useState('');
  const [location, setLocation] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');

  // Fetch video data
  useEffect(() => {
    const fetchVideoData = async () => {
      if (!videoId) return;
      setLoading(true);
      try {
        const response = await fetch(`${API_BASE_URL}/api/v1/feed/${videoId}`);
        if (response.ok) {
          const result = await response.json();
          const data = result.data || result;
          setVideoData(data);
          
          // Populate form fields
          setTitle(data.title || '');
          setDescription(data.description || '');
          setCompanyName(data.companyName || data.metadata?.companyName || '');
          setIndustry(data.industry || data.metadata?.industry || '');
          setCompanySize(data.companySize || data.metadata?.companySize || '');
          setCompanyWebsite(data.companyWebsite || data.metadata?.companyWebsite || '');
          setLocation(data.location || data.metadata?.location || '');
          setTags(data.tags || []);
        }
      } catch (error) {
        console.error('Error fetching video data:', error);
        Alert.alert(t('common.error'), t('common.loadFailed'));
      } finally {
        setLoading(false);
      }
    };
    fetchVideoData();
  }, [videoId]);

  const handleAddTag = () => {
    const trimmedTag = tagInput.trim().toLowerCase();
    if (trimmedTag && !tags.includes(trimmedTag) && tags.length < 10) {
      setTags([...tags, trimmedTag]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert(t('common.error'), t('validation.titleRequired'));
      return;
    }
    setSaving(true);
    try {
      const updateData = {
        title,
        description,
        tags,
        metadata: {
          companyName,
          industry,
          companySize,
          companyWebsite,
          location,
        },
      };

      const response = await fetch(`${API_BASE_URL}/api/v1/feed/${videoId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Origin': 'https://jobumi.com',
          ...(sessionToken && { 'Authorization': `Bearer ${sessionToken}` }),
        },
        body: JSON.stringify(updateData),
      });

      if (response.ok) {
        Alert.alert(t('common.success'), t('common.saveSuccess'), [
          { text: t('common.ok'), onPress: () => router.back() }
        ]);
      } else {
        const error = await response.json();
        Alert.alert(t('common.error'), error.message || t('common.saveFailed'));
      }
    } catch (error) {
      console.error('Error saving video:', error);
      Alert.alert(t('common.error'), t('common.saveFailed'));
    } finally {
      setSaving(false);
    }
  };

  const handleBack = () => {
    router.back();
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { paddingTop: insets.top }]}>
          <TouchableOpacity onPress={handleBack} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>{t('common.edit')}</Text>
          <View style={{ width: 60 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <TouchableOpacity onPress={handleBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>{t('common.edit')}</Text>
        <TouchableOpacity onPress={handleSave} disabled={saving} style={styles.saveBtn}>
          {saving ? (
            <ActivityIndicator size="small" color={colors.tint} />
          ) : (
            <Text style={[styles.saveText, { color: colors.tint }]}>{t('common.save')}</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Video Preview */}
        {videoData?.thumbnailUrl && (
          <Image source={{ uri: videoData.thumbnailUrl }} style={styles.videoPreview} resizeMode="cover" />
        )}

        {/* Title */}
        <View style={styles.formSection}>
          <Text style={[styles.label, { color: colors.text }]}>{t('post.title')}</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
            value={title}
            onChangeText={setTitle}
            placeholder={t('post.titlePlaceholder')}
            placeholderTextColor={colors.mutedText}
          />
        </View>

        {/* Company Name */}
        <View style={styles.formSection}>
          <Text style={[styles.label, { color: colors.text }]}>{t('companyProfile.name')}</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
            value={companyName}
            onChangeText={setCompanyName}
            placeholder={t('companyProfile.namePlaceholder')}
            placeholderTextColor={colors.mutedText}
          />
        </View>

        {/* Description */}
        <View style={styles.formSection}>
          <Text style={[styles.label, { color: colors.text }]}>{t('post.description')}</Text>
          <TextInput
            style={[styles.textArea, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
            value={description}
            onChangeText={setDescription}
            placeholder={t('post.descriptionPlaceholder')}
            placeholderTextColor={colors.mutedText}
            multiline
            numberOfLines={4}
          />
        </View>

        {/* Industry */}
        <View style={styles.formSection}>
          <Text style={[styles.label, { color: colors.text }]}>{t('companyProfile.industry')}</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
            value={industry}
            onChangeText={setIndustry}
            placeholder={t('companyProfile.industryPlaceholder')}
            placeholderTextColor={colors.mutedText}
          />
        </View>

        {/* Location */}
        <View style={styles.formSection}>
          <Text style={[styles.label, { color: colors.text }]}>{t('post.location')}</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
            value={location}
            onChangeText={setLocation}
            placeholder={t('post.locationPlaceholder')}
            placeholderTextColor={colors.mutedText}
          />
        </View>

        {/* Tags */}
        <View style={styles.formSection}>
          <Text style={[styles.label, { color: colors.text }]}>{t('post.tags')}</Text>
          <View style={styles.tagInputRow}>
            <TextInput
              style={[styles.tagInput, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
              value={tagInput}
              onChangeText={setTagInput}
              placeholder={t('post.addTag')}
              placeholderTextColor={colors.mutedText}
              onSubmitEditing={handleAddTag}
            />
            <TouchableOpacity style={[styles.addTagBtn, { backgroundColor: colors.tint }]} onPress={handleAddTag}>
              <Ionicons name="add" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
          <View style={styles.tagsContainer}>
            {tags.map((tag, index) => (
              <TouchableOpacity key={index} style={[styles.tag, { backgroundColor: colors.tint + '20' }]} onPress={() => handleRemoveTag(tag)}>
                <Text style={[styles.tagText, { color: colors.tint }]}>{tag}</Text>
                <Ionicons name="close" size={14} color={colors.tint} />
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 12 },
  backBtn: { padding: 8 },
  headerTitle: { fontSize: 18, fontWeight: '600' },
  saveBtn: { paddingHorizontal: 12, paddingVertical: 8 },
  saveText: { fontSize: 16, fontWeight: '600' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { flex: 1, paddingHorizontal: 16 },
  videoPreview: { width: '100%', height: 200, borderRadius: 12, marginBottom: 20, backgroundColor: '#000' },
  formSection: { marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '600', marginBottom: 8 },
  input: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 8, borderWidth: 1, fontSize: 16 },
  textArea: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 8, borderWidth: 1, fontSize: 16, minHeight: 100, textAlignVertical: 'top' },
  tagInputRow: { flexDirection: 'row', gap: 8 },
  tagInput: { flex: 1, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 8, borderWidth: 1, fontSize: 16 },
  addTagBtn: { width: 44, height: 44, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  tagsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  tag: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, gap: 4 },
  tagText: { fontSize: 14 },
});

