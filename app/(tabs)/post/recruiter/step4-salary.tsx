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
import { useThemeColor } from '@/components/Themed';
import { usePostStore } from '@/src/store/post-store';

// Period options
const PERIOD_OPTIONS = [
  { label: 'Per Year', value: 'per year' },
  { label: 'Per Month', value: 'per month' },
  { label: 'Per Hour', value: 'per hour' },
];

export default function Step4SalaryScreen() {
  const router = useRouter();
  const backgroundColor = useThemeColor({}, 'background');
  const { recruiterFormData, updateRecruiterFormData } = usePostStore();

  const [salaryMin, setSalaryMin] = useState(recruiterFormData.salaryMin || '');
  const [salaryMax, setSalaryMax] = useState(recruiterFormData.salaryMax || '');
  const [salaryPeriod, setSalaryPeriod] = useState(recruiterFormData.salaryPeriod || 'per year');

  const handleContinue = () => {
    console.log('➡️ [STEP4] Continue button pressed');
    console.log('📝 [STEP4] Salary data:', { salaryMin, salaryMax, salaryPeriod });

    // Save to store (salary is optional)
    updateRecruiterFormData({
      salaryMin,
      salaryMax,
      salaryPeriod,
    });

    console.log('✅ [STEP4] Data saved to store');
    console.log('🎯 [STEP4] Navigating to step5-questions...');

    // Navigate to next step
    router.push('/(tabs)/post/recruiter/step5-questions' as any);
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
            <View style={[styles.progressFill, { width: '57%' }]} />
          </View>
          <Text style={styles.progressText}>Step 4 of 7</Text>
        </View>

        <Text style={styles.title}>Salary Information</Text>
        <Text style={styles.subtitle}>Provide salary range for this position (optional)</Text>

        {/* Salary Range */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>Salary Range</Text>
          <View style={styles.salaryRow}>
            <TextInput
              style={[styles.input, styles.salaryInput]}
              value={salaryMin}
              onChangeText={setSalaryMin}
              placeholder="Min"
              placeholderTextColor="#999"
              keyboardType="numeric"
            />
            <Text style={styles.separator}>-</Text>
            <TextInput
              style={[styles.input, styles.salaryInput]}
              value={salaryMax}
              onChangeText={setSalaryMax}
              placeholder="Max"
              placeholderTextColor="#999"
              keyboardType="numeric"
            />
          </View>
        </View>

        {/* Salary Period */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>Period</Text>
          <View style={styles.radioGroup}>
            {PERIOD_OPTIONS.map((option) => (
              <TouchableOpacity
                key={option.value}
                style={[
                  styles.radioButton,
                  salaryPeriod === option.value && styles.radioButtonSelected,
                ]}
                onPress={() => setSalaryPeriod(option.value)}
                activeOpacity={0.7}
              >
                <View style={[
                  styles.radioCircle,
                  salaryPeriod === option.value && styles.radioCircleSelected,
                ]}>
                  {salaryPeriod === option.value && <View style={styles.radioInner} />}
                </View>
                <Text style={[
                  styles.radioLabel,
                  salaryPeriod === option.value && styles.radioLabelSelected,
                ]}>
                  {option.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.infoBox}>
          <Text style={styles.infoText}>
            💡 Tip: Providing a salary range can attract more qualified candidates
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
  input: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5E5E5', borderRadius: 12, paddingVertical: 14, paddingHorizontal: 16, fontSize: 16, color: '#333' },
  salaryRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  salaryInput: { flex: 1 },
  separator: { fontSize: 18, fontWeight: '700', color: '#666' },
  // Radio button styles for Period selection
  radioGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  radioButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    minWidth: 100,
  },
  radioButtonSelected: {
    borderColor: '#0047AB',
    backgroundColor: '#E8F0FE',
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#CCC',
    marginRight: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleSelected: {
    borderColor: '#0047AB',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#0047AB',
  },
  radioLabel: {
    fontSize: 15,
    color: '#333',
    fontWeight: '500',
  },
  radioLabelSelected: {
    color: '#0047AB',
    fontWeight: '600',
  },
  infoBox: { backgroundColor: '#E8F0FE', borderRadius: 12, padding: 16, marginTop: 8 },
  infoText: { fontSize: 14, color: '#0047AB', lineHeight: 20 },
  bottomButtons: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', padding: 20, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E5E5E5', gap: 12 },
  backButton: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 999, paddingVertical: 16, alignItems: 'center', borderWidth: 2, borderColor: '#E5E5E5' },
  backButtonText: { color: '#666', fontSize: 16, fontWeight: '700' },
  continueButton: { flex: 2, backgroundColor: '#0047AB', borderRadius: 999, paddingVertical: 16, alignItems: 'center' },
  continueButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});

