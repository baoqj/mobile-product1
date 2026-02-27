import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Switch,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useResumeStore } from '@/src/store/resume-store';
import { useThemeColor } from '@/components/Themed';
import { useTranslation } from '@/src/i18n';
import { Ionicons } from '@expo/vector-icons';

const TOTAL_STEPS = 8; // 移除 Questions 步骤
const CURRENT_STEP = 3;

export default function Step3EducationScreen() {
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

  const [educations, setEducations] = useState(
    resume?.education || []
  );

  // Update educations when resume data changes
  useEffect(() => {
    if (resume?.education && resume.education.length > 0) {
      console.log('Loading educations from resume:', resume.education);
      setEducations(resume.education);
    }
  }, [resume?.id]);

  const addEducation = () => {
    setEducations([
      ...educations,
      {
        school: '',
        degree: '',
        field: '',
        location: '',
        startDate: '',
        endDate: '',
        current: false,
        gpa: '',
      },
    ]);
  };

  const updateEducation = (index: number, field: string, value: any) => {
    const updated = [...educations];
    updated[index] = { ...updated[index], [field]: value };
    setEducations(updated);
  };

  const removeEducation = (index: number) => {
    setEducations(educations.filter((_, i) => i !== index));
  };

  const handleContinue = () => {
    if (resumeId && resume) {
      updateResume(resumeId, { education: educations, currentStep: CURRENT_STEP + 1 });
    }
    router.push(`/(tabs)/post/candidate/step4-languages?resumeId=${resumeId}` as any);
  };

  const handleBack = () => {
    // Save current content before going back
    if (resumeId && resume) {
      updateResume(resumeId, { education: educations });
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
          <Text style={[styles.progressText, { color: textColor }]}>
            Step {CURRENT_STEP} / {TOTAL_STEPS}
          </Text>
        </View>

        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: textColor }]}>
            {t('cvSteps.education')}
          </Text>
          <Text style={[styles.subtitle, { color: textColor, opacity: 0.6 }]}>
            Add your education history
          </Text>
        </View>

        {/* Education List */}
        {educations.map((edu, index) => (
          <View key={index} style={[styles.card, { backgroundColor: cardColor, borderColor }]}>
            <View style={styles.cardHeader}>
              <Text style={[styles.cardTitle, { color: textColor }]}>
                Education {index + 1}
              </Text>
              <TouchableOpacity onPress={() => removeEducation(index)}>
                <Ionicons name="trash-outline" size={20} color="#DC2626" />
              </TouchableOpacity>
            </View>

            <TextInput
              style={[styles.input, { backgroundColor, borderColor, color: textColor }]}
              placeholder="School / University"
              placeholderTextColor={textColor + '80'}
              value={edu.school}
              onChangeText={(text) => updateEducation(index, 'school', text)}
            />

            <TextInput
              style={[styles.input, { backgroundColor, borderColor, color: textColor }]}
              placeholder="Degree"
              placeholderTextColor={textColor + '80'}
              value={edu.degree}
              onChangeText={(text) => updateEducation(index, 'degree', text)}
            />

            <TextInput
              style={[styles.input, { backgroundColor, borderColor, color: textColor }]}
              placeholder="Field of Study"
              placeholderTextColor={textColor + '80'}
              value={edu.field}
              onChangeText={(text) => updateEducation(index, 'field', text)}
            />

            <View style={styles.row}>
              <TextInput
                style={[styles.halfInput, { backgroundColor, borderColor, color: textColor }]}
                placeholder="Start Date"
                placeholderTextColor={textColor + '80'}
                value={edu.startDate}
                onChangeText={(text) => updateEducation(index, 'startDate', text)}
              />
              <TextInput
                style={[styles.halfInput, { backgroundColor, borderColor, color: textColor }]}
                placeholder="End Date"
                placeholderTextColor={textColor + '80'}
                value={edu.endDate}
                editable={!edu.current}
                onChangeText={(text) => updateEducation(index, 'endDate', text)}
              />
            </View>

            <View style={styles.switchRow}>
              <Text style={[styles.switchLabel, { color: textColor }]}>
                Currently Studying
              </Text>
              <Switch
                value={edu.current}
                onValueChange={(value) => updateEducation(index, 'current', value)}
                trackColor={{ false: borderColor, true: primaryColor }}
              />
            </View>
          </View>
        ))}

        {/* Add Education Button */}
        <TouchableOpacity
          style={[styles.addButton, { borderColor: primaryColor }]}
          onPress={addEducation}
        >
          <Ionicons name="add-circle-outline" size={24} color={primaryColor} />
          <Text style={[styles.addButtonText, { color: primaryColor }]}>
            Add Education
          </Text>
        </TouchableOpacity>

        <View style={{ height: 100 }} />
      </ScrollView>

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
  row: { flexDirection: 'row', gap: 12 },
  halfInput: { flex: 1, borderWidth: 1, borderRadius: 8, padding: 12, marginBottom: 12, fontSize: 16 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  switchLabel: { fontSize: 16 },
  addButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderStyle: 'dashed', borderRadius: 12, padding: 16, marginBottom: 16 },
  addButtonText: { fontSize: 16, fontWeight: '600', marginLeft: 8 },
  bottomBar: { flexDirection: 'row', padding: 16, gap: 12, borderTopWidth: 1 },
  backButton: { flex: 1, borderWidth: 1, borderRadius: 8, padding: 16, alignItems: 'center' },
  backButtonText: { fontSize: 16, fontWeight: '600' },
  continueButton: { flex: 2, borderRadius: 8, padding: 16, alignItems: 'center' },
  continueButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
});

