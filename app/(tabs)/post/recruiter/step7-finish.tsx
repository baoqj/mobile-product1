import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useThemeColor } from '@/components/Themed';

export default function Step2GeneralScreen() {
  const router = useRouter();
  const backgroundColor = useThemeColor({}, 'background');

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: '28%' }]} />
          </View>
          <Text style={styles.progressText}>Step 2 of 7</Text>
        </View>

        <Text style={styles.title}>General Information</Text>
        <Text style={styles.subtitle}>Provide basic information about the job offer</Text>

        <View style={styles.placeholder}>
          <Text style={styles.placeholderText}>🚧 Coming Soon</Text>
          <Text style={styles.placeholderSubtext}>This step is under development</Text>
        </View>
      </ScrollView>

      <View style={styles.bottomButtons}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.continueButton}
          onPress={() => router.push('/(tabs)/post/recruiter/step3-specific' as any)}
        >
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
  placeholder: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 60 },
  placeholderText: { fontSize: 24, marginBottom: 8 },
  placeholderSubtext: { fontSize: 16, color: '#666' },
  bottomButtons: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', padding: 20, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E5E5E5', gap: 12 },
  backButton: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 999, paddingVertical: 16, alignItems: 'center', borderWidth: 2, borderColor: '#E5E5E5' },
  backButtonText: { color: '#666', fontSize: 16, fontWeight: '700' },
  continueButton: { flex: 2, backgroundColor: '#0047AB', borderRadius: 999, paddingVertical: 16, alignItems: 'center' },
  continueButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});

