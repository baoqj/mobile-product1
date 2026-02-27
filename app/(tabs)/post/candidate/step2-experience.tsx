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

export default function Step2ExperienceScreen() {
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

  const [experiences, setExperiences] = useState(
    resume?.experience || []
  );

  // Update experiences when resume data changes
  useEffect(() => {
    if (resume?.experience && resume.experience.length > 0) {
      console.log('Loading experiences from resume:', resume.experience);
      setExperiences(resume.experience);
    }
  }, [resume?.id]);

  const addExperience = () => {
    setExperiences([
      ...experiences,
      {
        title: '',
        company: '',
        location: '',
        startDate: '',
        endDate: '',
        description: '',
        responsibilities: [],
      },
    ]);
  };

  const updateExperience = (index: number, field: string, value: any) => {
    const updated = [...experiences];
    updated[index] = { ...updated[index], [field]: value };
    setExperiences(updated);
  };

  const removeExperience = (index: number) => {
    setExperiences(experiences.filter((_, i) => i !== index));
  };

  const handleContinue = () => {
    if (resumeId && resume) {
      updateResume(resumeId, { experience: experiences, currentStep: 3 });
    }
    router.push(`/(tabs)/post/candidate/step3-education?resumeId=${resumeId}` as any);
  };

  const handleBack = () => {
    // Save current content before going back
    if (resumeId && resume) {
      updateResume(resumeId, { experience: experiences });
    }
    router.back();
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: textColor }]}>
            {t('cvSteps.experience')}
          </Text>
          <Text style={[styles.subtitle, { color: textColor, opacity: 0.6 }]}>
            Add your work experience
          </Text>
        </View>

        {/* Experience List */}
        {experiences.map((exp, index) => (
          <View key={index} style={[styles.card, { backgroundColor: cardColor, borderColor }]}>
            <View style={styles.cardHeader}>
              <Text style={[styles.cardTitle, { color: textColor }]}>
                {t('cvSteps.experience')} {index + 1}
              </Text>
              <TouchableOpacity onPress={() => removeExperience(index)}>
                <Ionicons name="trash-outline" size={20} color="red" />
              </TouchableOpacity>
            </View>

            <TextInput
              style={[styles.input, { backgroundColor, borderColor, color: textColor }]}
              placeholder={t('cvSteps.jobTitle')}
              placeholderTextColor={textColor + '80'}
              value={exp.title}
              onChangeText={(text) => updateExperience(index, 'title', text)}
            />

            <TextInput
              style={[styles.input, { backgroundColor, borderColor, color: textColor }]}
              placeholder={t('cvSteps.company')}
              placeholderTextColor={textColor + '80'}
              value={exp.company}
              onChangeText={(text) => updateExperience(index, 'company', text)}
            />

            <TextInput
              style={[styles.input, { backgroundColor, borderColor, color: textColor }]}
              placeholder={t('cvSteps.location')}
              placeholderTextColor={textColor + '80'}
              value={exp.location}
              onChangeText={(text) => updateExperience(index, 'location', text)}
            />

            <View style={styles.row}>
              <TextInput
                style={[styles.halfInput, { backgroundColor, borderColor, color: textColor }]}
                placeholder={t('cvSteps.startDate')}
                placeholderTextColor={textColor + '80'}
                value={exp.startDate}
                onChangeText={(text) => updateExperience(index, 'startDate', text)}
              />
              <TextInput
                style={[styles.halfInput, { backgroundColor, borderColor, color: textColor }]}
                placeholder={t('cvSteps.endDate')}
                placeholderTextColor={textColor + '80'}
                value={exp.endDate}
                onChangeText={(text) => updateExperience(index, 'endDate', text)}
              />
            </View>

            <TextInput
              style={[styles.textArea, { backgroundColor, borderColor, color: textColor }]}
              placeholder={t('cvSteps.description')}
              placeholderTextColor={textColor + '80'}
              value={exp.description}
              onChangeText={(text) => updateExperience(index, 'description', text)}
              multiline
              numberOfLines={4}
            />
          </View>
        ))}

        {/* Add Experience Button */}
        <TouchableOpacity
          style={[styles.addButton, { borderColor: primaryColor }]}
          onPress={addExperience}
        >
          <Ionicons name="add-circle-outline" size={24} color={primaryColor} />
          <Text style={[styles.addButtonText, { color: primaryColor }]}>
            {t('cvSteps.addExperience')}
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
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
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
  card: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    fontSize: 16,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  halfInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    fontSize: 16,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    fontSize: 16,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  addButtonText: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  bottomBar: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
    borderTopWidth: 1,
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

