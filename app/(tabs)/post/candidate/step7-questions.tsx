import React, { useState } from 'react';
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

const TOTAL_STEPS = 9;
const CURRENT_STEP = 7;

const DEFAULT_QUESTIONS = [
  'What are your salary expectations?',
  'When can you start?',
  'Are you willing to relocate?',
  'Do you have work authorization?',
];

export default function Step7QuestionsScreen() {
  const { resumeId } = useLocalSearchParams<{ resumeId: string }>();
  const { currentResume, updateResume } = useResumeStore();
  const { t } = useTranslation();

  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const primaryColor = useThemeColor({}, 'tint');
  const cardColor = useThemeColor({}, 'card');
  const borderColor = useThemeColor({}, 'border');

  const [questions, setQuestions] = useState(
    currentResume?.questions || DEFAULT_QUESTIONS.map(q => ({ question: q, answer: '' }))
  );

  const updateAnswer = (index: number, answer: string) => {
    const updated = [...questions];
    updated[index] = { ...updated[index], answer };
    setQuestions(updated);
  };

  const handleContinue = () => {
    if (resumeId && currentResume) {
      updateResume(resumeId, { questions, currentStep: CURRENT_STEP + 1 });
    }
    router.push(`/(tabs)/post/candidate/step8-verification?resumeId=${resumeId}` as any);
  };

  const handleBack = () => {
    // Save current content before going back
    if (resumeId && currentResume) {
      updateResume(resumeId, { questions });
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
            {t('cvSteps.questions')}
          </Text>
          <Text style={[styles.subtitle, { color: textColor, opacity: 0.6 }]}>
            Answer common screening questions
          </Text>
        </View>

        {/* Questions */}
        {questions.map((q, index) => (
          <View key={index} style={[styles.questionCard, { backgroundColor: cardColor, borderColor }]}>
            <View style={styles.questionHeader}>
              <Ionicons name="help-circle-outline" size={20} color={primaryColor} />
              <Text style={[styles.questionText, { color: textColor }]}>
                {q.question}
              </Text>
            </View>
            <TextInput
              style={[styles.answerInput, { backgroundColor, borderColor, color: textColor }]}
              placeholder="Your answer..."
              placeholderTextColor={textColor + '80'}
              value={q.answer}
              onChangeText={(text) => updateAnswer(index, text)}
              multiline
              numberOfLines={3}
            />
          </View>
        ))}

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
  questionCard: { borderRadius: 12, borderWidth: 1, padding: 16, marginBottom: 16 },
  questionHeader: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12, gap: 8 },
  questionText: { flex: 1, fontSize: 16, fontWeight: '500' },
  answerInput: { borderWidth: 1, borderRadius: 8, padding: 12, fontSize: 16, minHeight: 80, textAlignVertical: 'top' },
  bottomBar: { flexDirection: 'row', padding: 16, gap: 12, borderTopWidth: 1 },
  backButton: { flex: 1, borderWidth: 1, borderRadius: 8, padding: 16, alignItems: 'center' },
  backButtonText: { fontSize: 16, fontWeight: '600' },
  continueButton: { flex: 2, borderRadius: 8, padding: 16, alignItems: 'center' },
  continueButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
});

