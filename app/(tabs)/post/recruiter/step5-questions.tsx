import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColor } from '@/components/Themed';
import { usePostStore } from '@/src/store/post-store';

export default function Step5QuestionsScreen() {
  const router = useRouter();
  const backgroundColor = useThemeColor({}, 'background');
  const { recruiterFormData, updateRecruiterFormData } = usePostStore();

  const [questions, setQuestions] = useState<string[]>(
    recruiterFormData.questions || ['']
  );

  const addQuestion = () => {
    setQuestions([...questions, '']);
  };

  const removeQuestion = (index: number) => {
    if (questions.length > 1) {
      setQuestions(questions.filter((_, i) => i !== index));
    }
  };

  const updateQuestion = (index: number, value: string) => {
    const newQuestions = [...questions];
    newQuestions[index] = value;
    setQuestions(newQuestions);
  };

  const handleContinue = () => {
    console.log('➡️ [STEP5] Continue button pressed');

    // Filter out empty questions
    const filteredQuestions = questions.filter(q => q.trim());

    console.log('📝 [STEP5] Questions:', filteredQuestions);

    // Save to store (questions are optional)
    updateRecruiterFormData({
      questions: filteredQuestions,
    });

    console.log('✅ [STEP5] Data saved to store');
    console.log('🎯 [STEP5] Navigating to step6-verification...');

    // Navigate to verification step
    router.push('/(tabs)/post/recruiter/step6-verification' as any);
  };

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: '71%' }]} />
          </View>
          <Text style={styles.progressText}>Step 5 of 7</Text>
        </View>

        <Text style={styles.title}>Screening Questions</Text>
        <Text style={styles.subtitle}>Add questions for candidates to answer (optional)</Text>

        <View style={styles.formGroup}>
          <View style={styles.listHeader}>
            <Text style={styles.label}>Questions</Text>
            <TouchableOpacity onPress={addQuestion}>
              <Ionicons name="add-circle" size={24} color="#0047AB" />
            </TouchableOpacity>
          </View>
          {questions.map((question, index) => (
            <View key={index} style={styles.questionContainer}>
              <TextInput
                style={styles.questionInput}
                value={question}
                onChangeText={(value) => updateQuestion(index, value)}
                placeholder={`Question ${index + 1}`}
                placeholderTextColor="#999"
                multiline
              />
              {questions.length > 1 && (
                <TouchableOpacity onPress={() => removeQuestion(index)}>
                  <Ionicons name="close-circle" size={24} color="#FF3B30" />
                </TouchableOpacity>
              )}
            </View>
          ))}
        </View>

        <View style={styles.infoBox}>
          <Text style={styles.infoText}>
            💡 Tip: Ask specific questions to help filter qualified candidates
          </Text>
        </View>
      </ScrollView>

      <View style={styles.bottomButtons}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.continueButton} onPress={handleContinue}>
          <Text style={styles.continueButtonText}>Continue</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1 },
  contentContainer: { padding: 20, paddingBottom: 100 },
  progressContainer: { marginBottom: 24 },
  progressBar: { height: 4, backgroundColor: '#E5E5E5', borderRadius: 2, marginBottom: 8 },
  progressFill: { height: '100%', backgroundColor: '#0047AB', borderRadius: 2 },
  progressText: { fontSize: 12, color: '#666', textAlign: 'center' },
  title: { fontSize: 28, fontWeight: '700', color: '#333', marginBottom: 8 },
  subtitle: { fontSize: 16, color: '#666', lineHeight: 24, marginBottom: 32 },
  formGroup: { marginBottom: 24 },
  label: { fontSize: 16, fontWeight: '600', color: '#333', marginBottom: 8 },
  listHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  questionContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 8 },
  questionInput: { flex: 1, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5E5E5', borderRadius: 12, paddingVertical: 12, paddingHorizontal: 16, fontSize: 14, color: '#333', minHeight: 44 },
  infoBox: { backgroundColor: '#E8F0FE', borderRadius: 12, padding: 16, marginTop: 8 },
  infoText: { fontSize: 14, color: '#0047AB', lineHeight: 20 },
  bottomButtons: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', padding: 20, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E5E5E5', gap: 12 },
  backButton: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 999, paddingVertical: 16, alignItems: 'center', borderWidth: 2, borderColor: '#E5E5E5' },
  backButtonText: { color: '#666', fontSize: 16, fontWeight: '700' },
  continueButton: { flex: 2, backgroundColor: '#0047AB', borderRadius: 999, paddingVertical: 16, alignItems: 'center' },
  continueButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});

