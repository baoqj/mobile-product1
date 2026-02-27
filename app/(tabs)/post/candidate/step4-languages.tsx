import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Modal,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useResumeStore } from '@/src/store/resume-store';
import { useThemeColor } from '@/components/Themed';
import { useTranslation } from '@/src/i18n';
import { Ionicons } from '@expo/vector-icons';

const TOTAL_STEPS = 8; // 移除 Questions 步骤
const CURRENT_STEP = 4;

const PROFICIENCY_LEVELS = [
  { key: 'native', label: 'Native' },
  { key: 'fluent', label: 'Fluent' },
  { key: 'advanced', label: 'Advanced' },
  { key: 'intermediate', label: 'Intermediate' },
  { key: 'beginner', label: 'Beginner' },
];

export default function Step4LanguagesScreen() {
  const { resumeId } = useLocalSearchParams<{ resumeId: string }>();
  const { currentResume, updateResume, resumes } = useResumeStore();
  const { t } = useTranslation();

  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const primaryColor = useThemeColor({}, 'tint');
  const cardColor = useThemeColor({}, 'card');
  const borderColor = useThemeColor({}, 'border');

  // Find the resume from store if currentResume is not available
  const resume = currentResume || resumes.find(r => r.id === resumeId);

  const [languages, setLanguages] = useState(
    resume?.languages || []
  );
  const [showProficiencyModal, setShowProficiencyModal] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  // Update languages when resume data changes
  useEffect(() => {
    if (resume) {
      console.log('[Step4-Languages] Loading languages from resume:', resume.languages);
      setLanguages(resume.languages || []);
    }
  }, [resume?.id, resume?.languages]);

  const addLanguage = () => {
    setLanguages([
      ...languages,
      {
        language: '',
        proficiency: 'intermediate',
      },
    ]);
  };

  const updateLanguage = (index: number, field: string, value: any) => {
    const updated = [...languages];
    updated[index] = { ...updated[index], [field]: value };
    setLanguages(updated);
  };

  const removeLanguage = (index: number) => {
    setLanguages(languages.filter((_, i) => i !== index));
  };

  const openProficiencyModal = (index: number) => {
    setEditingIndex(index);
    setShowProficiencyModal(true);
  };

  const selectProficiency = (proficiency: string) => {
    if (editingIndex !== null) {
      updateLanguage(editingIndex, 'proficiency', proficiency);
    }
    setShowProficiencyModal(false);
    setEditingIndex(null);
  };

  const handleContinue = () => {
    if (resumeId && resume) {
      updateResume(resumeId, { languages, currentStep: CURRENT_STEP + 1 });
    }
    router.push(`/(tabs)/post/candidate/step5-bio?resumeId=${resumeId}` as any);
  };

  const handleBack = () => {
    // Save current content before going back
    if (resumeId && resume) {
      updateResume(resumeId, { languages });
    }
    router.back();
  };

  const getProficiencyLabel = (key: string) => {
    const level = PROFICIENCY_LEVELS.find(l => l.key === key);
    return level ? level.label : key;
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Progress */}
        <View style={styles.progressContainer}>
          <View style={[styles.progressBar, { backgroundColor: borderColor }]}>
            <View style={[styles.progressFill, { width: `${(CURRENT_STEP / TOTAL_STEPS) * 100}%`, backgroundColor: primaryColor }]} />
          </View>
          <Text style={[styles.progressText, { color: textColor }]}>
            Step {CURRENT_STEP} / {TOTAL_STEPS}
          </Text>
        </View>

        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: textColor }]}>
            {t('cvSteps.languages')}
          </Text>
          <Text style={[styles.subtitle, { color: textColor, opacity: 0.6 }]}>
            Add languages you speak
          </Text>
        </View>

        {/* Language List */}
        {languages.map((lang, index) => (
          <View key={index} style={[styles.card, { backgroundColor: cardColor, borderColor }]}>
            <View style={styles.cardHeader}>
              <Text style={[styles.cardTitle, { color: textColor }]}>
                Language {index + 1}
              </Text>
              <TouchableOpacity onPress={() => removeLanguage(index)}>
                <Ionicons name="trash-outline" size={20} color="#DC2626" />
              </TouchableOpacity>
            </View>

            <TextInput
              style={[styles.input, { backgroundColor, borderColor, color: textColor }]}
              placeholder="Language name"
              placeholderTextColor={textColor + '80'}
              value={lang.language}
              onChangeText={(text) => updateLanguage(index, 'language', text)}
            />

            <TouchableOpacity
              style={[styles.selectButton, { backgroundColor, borderColor }]}
              onPress={() => openProficiencyModal(index)}
            >
              <Text style={[styles.selectButtonText, { color: textColor }]}>
                {getProficiencyLabel(lang.proficiency)}
              </Text>
              <Ionicons name="chevron-down" size={20} color={textColor} />
            </TouchableOpacity>
          </View>
        ))}

        {/* Add Language Button */}
        <TouchableOpacity
          style={[styles.addButton, { borderColor: primaryColor }]}
          onPress={addLanguage}
        >
          <Ionicons name="add-circle-outline" size={24} color={primaryColor} />
          <Text style={[styles.addButtonText, { color: primaryColor }]}>
            {t('cvSteps.addLanguage')}
          </Text>
        </TouchableOpacity>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Proficiency Modal */}
      <Modal
        visible={showProficiencyModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowProficiencyModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: cardColor }]}>
            <Text style={[styles.modalTitle, { color: textColor }]}>
              Select Proficiency
            </Text>
            {PROFICIENCY_LEVELS.map((level) => (
              <TouchableOpacity
                key={level.key}
                style={[styles.modalOption, { borderColor }]}
                onPress={() => selectProficiency(level.key)}
              >
                <Text style={[styles.modalOptionText, { color: textColor }]}>
                  {level.label}
                </Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={[styles.modalCancelButton, { borderColor }]}
              onPress={() => setShowProficiencyModal(false)}
            >
              <Text style={[styles.modalCancelText, { color: textColor }]}>
                {t('common.cancel')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Bottom Buttons */}
      <View style={[styles.bottomBar, { backgroundColor: cardColor, borderTopColor: borderColor }]}>
        <TouchableOpacity
          style={[styles.backButton, { borderColor }]}
          onPress={handleBack}
        >
          <Text style={[styles.backButtonText, { color: textColor }]}>
            {t('cvSteps.back')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.continueButton, { backgroundColor: primaryColor }]}
          onPress={handleContinue}
        >
          <Text style={styles.continueButtonText}>
            {t('cvSteps.continue')}
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollView: { flex: 1 },
  scrollContent: { padding: 20 },
  progressContainer: { marginBottom: 24 },
  progressBar: { height: 4, borderRadius: 2, marginBottom: 8 },
  progressFill: { height: '100%', borderRadius: 2 },
  progressText: { fontSize: 12, textAlign: 'center' },
  header: { marginBottom: 24 },
  title: { fontSize: 28, fontWeight: 'bold', marginBottom: 8 },
  subtitle: { fontSize: 16 },
  card: { borderRadius: 12, borderWidth: 1, padding: 16, marginBottom: 16 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  cardTitle: { fontSize: 18, fontWeight: '600' },
  input: { borderWidth: 1, borderRadius: 8, padding: 12, marginBottom: 12, fontSize: 16 },
  selectButton: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderRadius: 8, padding: 12 },
  selectButtonText: { fontSize: 16 },
  addButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderStyle: 'dashed', borderRadius: 12, padding: 16, marginBottom: 16 },
  addButtonText: { fontSize: 16, fontWeight: '600', marginLeft: 8 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingBottom: 40 },
  modalTitle: { fontSize: 18, fontWeight: '600', marginBottom: 16, textAlign: 'center' },
  modalOption: { padding: 16, borderBottomWidth: 1 },
  modalOptionText: { fontSize: 16, textAlign: 'center' },
  modalCancelButton: { padding: 16, marginTop: 8, borderWidth: 1, borderRadius: 8 },
  modalCancelText: { fontSize: 16, textAlign: 'center' },
  bottomBar: { flexDirection: 'row', padding: 16, gap: 12, borderTopWidth: 1 },
  backButton: { flex: 1, borderWidth: 1, borderRadius: 8, padding: 16, alignItems: 'center' },
  backButtonText: { fontSize: 16, fontWeight: '600' },
  continueButton: { flex: 2, borderRadius: 8, padding: 16, alignItems: 'center' },
  continueButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
});

