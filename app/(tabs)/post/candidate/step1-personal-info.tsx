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
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useResumeStore } from '@/src/store/resume-store';
import { useThemeColor } from '@/components/Themed';
import { useTranslation } from '@/src/i18n';
import { Ionicons } from '@expo/vector-icons';

const TOTAL_STEPS = 8; // 移除 Questions 步骤
const CURRENT_STEP = 1;

export default function Step1PersonalInfoScreen() {
  const { resumeId: passedResumeId } = useLocalSearchParams<{ resumeId: string }>();
  const { currentResume, updateResume, resumes, addResume, setCurrentResume } = useResumeStore();
  const { t } = useTranslation();

  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const primaryColor = useThemeColor({}, 'tint');
  const cardColor = useThemeColor({}, 'card');
  const borderColor = useThemeColor({}, 'border');
  const mutedColor = textColor + '80';

  // 确保有 resumeId - 如果没有，创建一个新的
  const [resumeId, setResumeId] = useState(passedResumeId);

  useEffect(() => {
    if (!resumeId && !currentResume) {
      // 创建新的简历
      const newResume = {
        id: Date.now().toString(),
        title: 'My Resume',
        fileName: '',
        status: 'draft' as const,
        currentStep: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      console.log('[Step1-PersonalInfo] Creating new resume:', newResume.id);
      addResume(newResume);
      setCurrentResume(newResume);
      setResumeId(newResume.id);
    } else if (!resumeId && currentResume) {
      setResumeId(currentResume.id);
    }
  }, [resumeId, currentResume]);

  // Find the resume from store
  const resume = currentResume || resumes.find(r => r.id === resumeId);

  // Editable fields
  const [positionApplied, setPositionApplied] = useState(
    resume?.positionApplied || resume?.extractedData?.desired_position || ''
  );
  const [personalInfo, setPersonalInfo] = useState({
    name: resume?.personalInfo?.name || '',
    email: resume?.personalInfo?.email || '',
    phone: resume?.personalInfo?.phone || '',
    location: resume?.personalInfo?.location || '',
  });

  // Sync with resume data on mount/change
  useEffect(() => {
    if (resume) {
      setPositionApplied(resume.positionApplied || resume.extractedData?.desired_position || '');
      setPersonalInfo({
        name: resume.personalInfo?.name || '',
        email: resume.personalInfo?.email || '',
        phone: resume.personalInfo?.phone || '',
        location: resume.personalInfo?.location || '',
      });
    }
  }, [resume?.id]);

  const handleContinue = () => {
    if (resumeId && resume) {
      updateResume(resumeId, {
        positionApplied,
        personalInfo,
        currentStep: CURRENT_STEP + 1,
      });
    }
    router.push(`/(tabs)/post/candidate/step2-experience?resumeId=${resumeId}` as any);
  };

  const handleBack = () => {
    // Save before going back
    if (resumeId && resume) {
      updateResume(resumeId, { positionApplied, personalInfo });
    }
    router.back();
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
          <Text style={[styles.progressText, { color: mutedColor }]}>
            Step {CURRENT_STEP} / {TOTAL_STEPS}
          </Text>
        </View>

        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: textColor }]}>Personal Information</Text>
          <Text style={[styles.subtitle, { color: mutedColor }]}>
            Review and edit your personal details
          </Text>
        </View>

        {/* Position Applied */}
        <View style={[styles.section, { backgroundColor: cardColor, borderColor }]}>
          <Text style={[styles.sectionTitle, { color: textColor }]}>
            <Ionicons name="briefcase-outline" size={18} /> Position Applied *
          </Text>
          <TextInput
            style={[styles.input, { color: textColor, borderColor, backgroundColor }]}
            value={positionApplied}
            onChangeText={setPositionApplied}
            placeholder="e.g., Software Engineer"
            placeholderTextColor={mutedColor}
          />
        </View>

        {/* Personal Info */}
        <View style={[styles.section, { backgroundColor: cardColor, borderColor }]}>
          <Text style={[styles.sectionTitle, { color: textColor }]}>
            <Ionicons name="person-outline" size={18} /> Contact Information
          </Text>

          <Text style={[styles.inputLabel, { color: mutedColor }]}>Full Name *</Text>
          <TextInput
            style={[styles.input, { color: textColor, borderColor, backgroundColor }]}
            value={personalInfo.name}
            onChangeText={(v) => setPersonalInfo(p => ({ ...p, name: v }))}
            placeholder="Your full name"
            placeholderTextColor={mutedColor}
          />

          <Text style={[styles.inputLabel, { color: mutedColor }]}>Email *</Text>
          <TextInput
            style={[styles.input, { color: textColor, borderColor, backgroundColor }]}
            value={personalInfo.email}
            onChangeText={(v) => setPersonalInfo(p => ({ ...p, email: v }))}
            placeholder="your.email@example.com"
            placeholderTextColor={mutedColor}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <Text style={[styles.inputLabel, { color: mutedColor }]}>Phone</Text>
          <TextInput
            style={[styles.input, { color: textColor, borderColor, backgroundColor }]}
            value={personalInfo.phone}
            onChangeText={(v) => setPersonalInfo(p => ({ ...p, phone: v }))}
            placeholder="+1 234 567 8900"
            placeholderTextColor={mutedColor}
            keyboardType="phone-pad"
          />

          <Text style={[styles.inputLabel, { color: mutedColor }]}>Location</Text>
          <TextInput
            style={[styles.input, { color: textColor, borderColor, backgroundColor }]}
            value={personalInfo.location}
            onChangeText={(v) => setPersonalInfo(p => ({ ...p, location: v }))}
            placeholder="City, Country"
            placeholderTextColor={mutedColor}
          />
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Bottom Buttons */}
      <View style={[styles.bottomBar, { backgroundColor: cardColor, borderTopColor: borderColor }]}>
        <TouchableOpacity style={[styles.backButton, { borderColor }]} onPress={handleBack}>
          <Text style={[styles.backButtonText, { color: textColor }]}>{t('cvSteps.back')}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.continueButton, { backgroundColor: primaryColor }]} onPress={handleContinue}>
          <Text style={styles.continueButtonText}>{t('cvSteps.continue')}</Text>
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
  section: { borderRadius: 12, borderWidth: 1, padding: 16, marginBottom: 16 },
  sectionTitle: { fontSize: 18, fontWeight: '600', marginBottom: 16 },
  inputLabel: { fontSize: 13, marginBottom: 4, marginTop: 12 },
  input: { fontSize: 16, borderWidth: 1, borderRadius: 8, padding: 12, marginBottom: 4 },
  bottomBar: { flexDirection: 'row', padding: 16, gap: 12, borderTopWidth: 1 },
  backButton: { flex: 1, borderWidth: 1, borderRadius: 8, padding: 16, alignItems: 'center' },
  backButtonText: { fontSize: 16, fontWeight: '600' },
  continueButton: { flex: 2, borderRadius: 8, padding: 16, alignItems: 'center' },
  continueButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
});

