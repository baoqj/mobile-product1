import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColor } from '@/components/Themed';
import { usePostStore } from '@/src/store/post-store';

export default function Step3SpecificScreen() {
  const router = useRouter();
  const backgroundColor = useThemeColor({}, 'background');
  const { recruiterFormData, updateRecruiterFormData } = usePostStore();

  const [description, setDescription] = useState(recruiterFormData.description || '');
  // 确保数组字段始终是有效的数组，防止 .map is not a function 错误
  const [responsibilities, setResponsibilities] = useState<string[]>(
    Array.isArray(recruiterFormData.responsibilities) && recruiterFormData.responsibilities.length > 0
      ? recruiterFormData.responsibilities
      : ['']
  );
  const [requirements, setRequirements] = useState<string[]>(
    Array.isArray(recruiterFormData.requirements) && recruiterFormData.requirements.length > 0
      ? recruiterFormData.requirements
      : ['']
  );
  const [benefits, setBenefits] = useState<string[]>(
    Array.isArray(recruiterFormData.benefits) && recruiterFormData.benefits.length > 0
      ? recruiterFormData.benefits
      : ['']
  );
  const [skills, setSkills] = useState<string[]>(
    Array.isArray(recruiterFormData.skills) && recruiterFormData.skills.length > 0
      ? recruiterFormData.skills
      : ['']
  );

  const addItem = (list: string[], setList: (items: string[]) => void) => {
    setList([...list, '']);
  };

  const removeItem = (list: string[], setList: (items: string[]) => void, index: number) => {
    if (list.length > 1) {
      setList(list.filter((_, i) => i !== index));
    }
  };

  const updateItem = (list: string[], setList: (items: string[]) => void, index: number, value: string) => {
    const newList = [...list];
    newList[index] = value;
    setList(newList);
  };

  const handleContinue = () => {
    console.log('➡️ [STEP3] Continue button pressed');

    // Filter out empty items
    const filteredResponsibilities = responsibilities.filter(r => r.trim());
    const filteredRequirements = requirements.filter(r => r.trim());
    const filteredBenefits = benefits.filter(b => b.trim());
    const filteredSkills = skills.filter(s => s.trim());

    console.log('📝 [STEP3] Form data:', {
      description: description.substring(0, 50) + '...',
      responsibilities: filteredResponsibilities.length,
      requirements: filteredRequirements.length,
      benefits: filteredBenefits.length,
      skills: filteredSkills.length,
    });

    // Validation
    if (!description.trim()) {
      console.warn('⚠️ [STEP3] Validation failed: Description is empty');
      Alert.alert('Required Field', 'Please enter a job description');
      return;
    }

    // Save to store
    updateRecruiterFormData({
      description,
      responsibilities: filteredResponsibilities,
      requirements: filteredRequirements,
      benefits: filteredBenefits,
      skills: filteredSkills,
    });

    console.log('✅ [STEP3] Data saved to store');
    console.log('🎯 [STEP3] Navigating to step4-salary...');

    // Navigate to next step
    router.push('/(tabs)/post/recruiter/step4-salary' as any);
  };

  const renderListInput = (
    title: string,
    list: string[],
    setList: (items: string[]) => void,
    placeholder: string
  ) => {
    // 安全检查：确保 list 是有效数组
    const safeList = Array.isArray(list) ? list : [''];

    return (
      <View style={styles.formGroup}>
        <View style={styles.listHeader}>
          <Text style={styles.label}>{title}</Text>
          <TouchableOpacity onPress={() => addItem(safeList, setList)}>
            <Ionicons name="add-circle" size={24} color="#0047AB" />
          </TouchableOpacity>
        </View>
        {safeList.map((item, index) => (
          <View key={index} style={styles.listItemContainer}>
            <TextInput
              style={styles.listInput}
              value={item}
              onChangeText={(value) => updateItem(safeList, setList, index, value)}
              placeholder={placeholder}
              placeholderTextColor="#999"
              multiline
            />
            {safeList.length > 1 && (
              <TouchableOpacity onPress={() => removeItem(safeList, setList, index)}>
                <Ionicons name="close-circle" size={24} color="#FF3B30" />
              </TouchableOpacity>
            )}
          </View>
        ))}
      </View>
    );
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
            <View style={[styles.progressFill, { width: '43%' }]} />
          </View>
          <Text style={styles.progressText}>Step 3 of 7</Text>
        </View>

        <Text style={styles.title}>Specific Information</Text>
        <Text style={styles.subtitle}>Provide detailed information about the position</Text>

        {/* Job Description */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>Job Description *</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={description}
            onChangeText={setDescription}
            placeholder="Describe the role and what the candidate will be doing..."
            placeholderTextColor="#999"
            multiline
            numberOfLines={6}
            textAlignVertical="top"
          />
        </View>

        {/* Responsibilities */}
        {renderListInput('Responsibilities', responsibilities, setResponsibilities, 'Add a responsibility')}

        {/* Requirements */}
        {renderListInput('Requirements', requirements, setRequirements, 'Add a requirement')}

        {/* Benefits */}
        {renderListInput('Benefits', benefits, setBenefits, 'Add a benefit')}

        {/* Skills */}
        {renderListInput('Required Skills', skills, setSkills, 'Add a skill')}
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
  progressContainer: {
    marginBottom: 24,
  },
  progressBar: {
    height: 4,
    backgroundColor: '#E5E5E5',
    borderRadius: 2,
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#0047AB',
    borderRadius: 2,
  },
  progressText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#333',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    lineHeight: 24,
    marginBottom: 32,
  },
  formGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#333',
  },
  textArea: {
    minHeight: 120,
    textAlignVertical: 'top',
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  listItemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  listInput: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    fontSize: 14,
    color: '#333',
    minHeight: 44,
  },
  bottomButtons: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
    gap: 12,
  },
  backButton: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E5E5E5',
  },
  backButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '700',
  },
  continueButton: {
    flex: 2,
    backgroundColor: '#0047AB',
    borderRadius: 999,
    paddingVertical: 16,
    alignItems: 'center',
  },
  continueButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});

