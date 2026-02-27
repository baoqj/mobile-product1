import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useResumeStore } from '@/src/store/resume-store';
import { useThemeColor } from '@/components/Themed';
import { useTranslation } from '@/src/i18n';
import { generateCandidateBio } from '@/src/services/groq-ai';
import { Ionicons } from '@expo/vector-icons';

const TOTAL_STEPS = 8; // 移除 Questions 步骤
const CURRENT_STEP = 5;

export default function Step5BioScreen() {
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

  const [bio, setBio] = useState(resume?.bio || resume?.summary || '');
  const [isGenerating, setIsGenerating] = useState(false);

  // Update bio when resume data changes
  useEffect(() => {
    if (resume?.bio) {
      setBio(resume.bio);
    } else if (resume?.summary) {
      setBio(resume.summary);
    }
  }, [resume?.id]);

  const handleGenerateBio = async () => {
    if (!resume) return;

    setIsGenerating(true);
    try {
      let generatedBio = '';

      // 直接使用 Groq API 生成 bio（CV API bio 端点不可靠）
      console.log('[Step5-Bio] Using Groq API to generate bio');
      generatedBio = await generateCandidateBio({
        name: resume.personalInfo?.name,
        positionApplied: resume.positionApplied,
        skills: resume.skills,
        experience: resume.experience?.map(e => ({
          title: e.title,
          company: e.company,
          description: e.description,
        })),
        education: resume.education?.map(e => ({
          school: e.school,
          degree: e.degree,
          field: e.field,
        })),
      });

      if (generatedBio) {
        setBio(generatedBio);
        Alert.alert('Success', t('cvSteps.bioGenerated'));
      } else {
        Alert.alert('Info', 'No bio generated. Please write your bio manually.');
      }
    } catch (error) {
      console.error('[Step5-Bio] Error generating bio:', error);
      Alert.alert('Error', 'Failed to generate bio. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleContinue = () => {
    if (resumeId && resume) {
      updateResume(resumeId, { bio, currentStep: 6 });
    }
    router.push(`/(tabs)/post/candidate/step6-video?resumeId=${resumeId}` as any);
  };

  const handleBack = () => {
    // Save current content before going back
    if (resumeId && resume) {
      updateResume(resumeId, { bio });
    }
    router.back();
  };

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: textColor }]}>
            {t('cvSteps.bio')}
          </Text>
          <Text style={[styles.subtitle, { color: textColor, opacity: 0.6 }]}>
            Write a brief introduction about yourself
          </Text>
        </View>

        {/* Generate Bio Button */}
        <TouchableOpacity
          style={[styles.generateButton, { backgroundColor: primaryColor }]}
          onPress={handleGenerateBio}
          disabled={isGenerating}
        >
          {isGenerating ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Ionicons name="sparkles" size={20} color="#FFFFFF" />
              <Text style={styles.generateButtonText}>
                {t('cvSteps.generateBio')}
              </Text>
            </>
          )}
        </TouchableOpacity>

        {isGenerating && (
          <Text style={[styles.generatingText, { color: textColor, opacity: 0.6 }]}>
            {t('cvSteps.generatingBio')}
          </Text>
        )}

        {/* Bio Text Area */}
        <TextInput
          style={[styles.textArea, { backgroundColor: cardColor, borderColor, color: textColor }]}
          placeholder="Tell us about yourself..."
          placeholderTextColor={textColor + '80'}
          value={bio}
          onChangeText={setBio}
          multiline
          numberOfLines={10}
          textAlignVertical="top"
        />

        <View style={{ height: 100 }} />
      </ScrollView>

      <View style={[styles.bottomButtons, { backgroundColor: cardColor, borderTopColor: borderColor }]}>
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
    paddingBottom: 100,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
  },
  generateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
    gap: 8,
  },
  generateButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  generatingText: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 16,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    minHeight: 200,
  },
  bottomButtons: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    padding: 16,
    borderTopWidth: 1,
    gap: 12,
  },
  backButton: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  continueButton: {
    flex: 2,
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
  },
  continueButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

