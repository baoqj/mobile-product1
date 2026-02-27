import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, ActivityIndicator, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColor } from '@/components/Themed';
import { usePostStore } from '@/src/store/post-store';
import { useTranslation } from '@/src/i18n';

const { width } = Dimensions.get('window');

// Predefined categories for video content
const CATEGORIES = [
  { id: 'career_tips', label: 'Career Tips', icon: 'bulb-outline' },
  { id: 'company_culture', label: 'Company Culture', icon: 'people-outline' },
  { id: 'industry_insights', label: 'Industry Insights', icon: 'trending-up-outline' },
  { id: 'skills_showcase', label: 'Skills Showcase', icon: 'star-outline' },
  { id: 'day_in_life', label: 'Day in Life', icon: 'sunny-outline' },
  { id: 'interview_tips', label: 'Interview Tips', icon: 'chatbubbles-outline' },
  { id: 'project_demo', label: 'Project Demo', icon: 'code-slash-outline' },
  { id: 'other', label: 'Other', icon: 'ellipsis-horizontal-outline' },
];

export default function VideoContentStep2Screen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const backgroundColor = useThemeColor({}, 'background');
  const { videoContentFormData, updateVideoContentFormData } = usePostStore();

  const [title, setTitle] = useState(videoContentFormData.title || '');
  const [description, setDescription] = useState(videoContentFormData.description || '');
  const [selectedCategory, setSelectedCategory] = useState(videoContentFormData.category || '');
  const [tags, setTags] = useState<string[]>(videoContentFormData.tags || []);
  const [tagInput, setTagInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  // Auto-generate title and tags using AI (placeholder for now)
  const handleAIGenerate = async () => {
    setIsGenerating(true);
    // TODO: Call AI API to generate title, description, and tags from video
    // For now, just simulate a delay
    await new Promise(resolve => setTimeout(resolve, 1500));
    setTitle('My Professional Journey');
    setDescription('Sharing my experience and insights in the tech industry.');
    setTags(['career', 'tech', 'professional']);
    setIsGenerating(false);
  };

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

  const handleContinue = () => {
    updateVideoContentFormData({
      title,
      description,
      category: selectedCategory,
      tags,
    });
    router.push('/(tabs)/post/video-content/step3-edit' as any);
  };

  const handleBack = () => {
    router.back();
  };

  const isValid = title.trim().length > 0 && selectedCategory;

  return (
    <View style={[styles.container, { backgroundColor, paddingTop: insets.top }]}>
      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack}><Ionicons name="arrow-back" size={24} color="#333" /></TouchableOpacity>
          <Text style={styles.headerTitle}>{t('post.postVideoContent')}</Text>
          <View style={{ width: 24 }} />
        </View>

        <Text style={styles.stepTitle}>Step 2: Add Details</Text>
        <Text style={styles.stepDescription}>Add a title, description, and tags to help others discover your video.</Text>

        {/* AI Generate Button */}
        <TouchableOpacity style={styles.aiButton} onPress={handleAIGenerate} disabled={isGenerating}>
          {isGenerating ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <Ionicons name="sparkles" size={20} color="#FFF" />
          )}
          <Text style={styles.aiButtonText}>{isGenerating ? 'Generating...' : 'AI Generate'}</Text>
        </TouchableOpacity>

        {/* Title Input */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Title *</Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder="Enter a catchy title"
            placeholderTextColor="#999"
            maxLength={100}
          />
          <Text style={styles.charCount}>{title.length}/100</Text>
        </View>

        {/* Description Input */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={description}
            onChangeText={setDescription}
            placeholder="Describe your video..."
            placeholderTextColor="#999"
            multiline
            numberOfLines={4}
            maxLength={500}
          />
          <Text style={styles.charCount}>{description.length}/500</Text>
        </View>

        {/* Category Selection */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Category *</Text>
          <View style={styles.categoriesGrid}>
            {CATEGORIES.map(cat => (
              <TouchableOpacity
                key={cat.id}
                style={[styles.categoryChip, selectedCategory === cat.id && styles.categoryChipSelected]}
                onPress={() => setSelectedCategory(cat.id)}
              >
                <Ionicons name={cat.icon as any} size={16} color={selectedCategory === cat.id ? '#FFF' : '#666'} />
                <Text style={[styles.categoryChipText, selectedCategory === cat.id && styles.categoryChipTextSelected]}>{cat.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Tags Input */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Tags ({tags.length}/10)</Text>
          <View style={styles.tagInputRow}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              value={tagInput}
              onChangeText={setTagInput}
              placeholder="Add a tag"
              placeholderTextColor="#999"
              onSubmitEditing={handleAddTag}
              returnKeyType="done"
            />
            <TouchableOpacity style={styles.addTagButton} onPress={handleAddTag}>
              <Ionicons name="add" size={24} color="#FFF" />
            </TouchableOpacity>
          </View>
          <View style={styles.tagsContainer}>
            {tags.map(tag => (
              <View key={tag} style={styles.tag}>
                <Text style={styles.tagText}>#{tag}</Text>
                <TouchableOpacity onPress={() => handleRemoveTag(tag)}><Ionicons name="close-circle" size={18} color="#666" /></TouchableOpacity>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Bottom Action */}
      <View style={styles.bottomAction}>
        <TouchableOpacity style={[styles.continueButton, !isValid && styles.disabledButton]} onPress={handleContinue} disabled={!isValid}>
          <Text style={styles.continueButtonText}>Continue</Text>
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
  aiButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#7B1FA2', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 8, marginBottom: 24 },
  aiButtonText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
  inputGroup: { marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 8 },
  input: { backgroundColor: '#F5F5F5', borderRadius: 8, paddingHorizontal: 16, paddingVertical: 12, fontSize: 16, color: '#333' },
  textArea: { height: 100, textAlignVertical: 'top' },
  charCount: { fontSize: 12, color: '#999', textAlign: 'right', marginTop: 4 },
  categoriesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  categoryChip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#F5F5F5', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1, borderColor: '#E0E0E0' },
  categoryChipSelected: { backgroundColor: '#0047AB', borderColor: '#0047AB' },
  categoryChipText: { fontSize: 13, color: '#666' },
  categoryChipTextSelected: { color: '#FFF' },
  tagInputRow: { flexDirection: 'row', gap: 8 },
  addTagButton: { backgroundColor: '#0047AB', width: 48, height: 48, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  tagsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#E3F2FD', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 16 },
  tagText: { fontSize: 14, color: '#1976D2' },
  bottomAction: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 20, backgroundColor: '#FFF', borderTopWidth: 1, borderTopColor: '#E0E0E0' },
  continueButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#0047AB', paddingVertical: 16, borderRadius: 8 },
  disabledButton: { opacity: 0.5 },
  continueButtonText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
});

