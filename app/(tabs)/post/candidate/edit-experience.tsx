import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, TouchableOpacity, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { router, useLocalSearchParams, Stack } from 'expo-router';
import { useResumeStore } from '@/src/store/resume-store';
import { useThemeColor } from '@/components/Themed';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function EditExperienceScreen() {
  const { resumeId, index } = useLocalSearchParams<{ resumeId: string; index?: string }>();
  const { resumes, updateResume } = useResumeStore();
  const insets = useSafeAreaInsets();
  const isNew = index === undefined || index === 'new';
  const expIndex = isNew ? -1 : parseInt(index, 10);

  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const primaryColor = useThemeColor({}, 'tint');
  const cardColor = useThemeColor({}, 'card');
  const borderColor = useThemeColor({}, 'border');
  const mutedColor = useThemeColor({}, 'mutedText');

  const resume = resumes.find(r => r.id === resumeId);
  const existingExp = !isNew && resume?.experience?.[expIndex];

  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [location, setLocation] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [current, setCurrent] = useState(false);
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (existingExp) {
      setTitle(existingExp.title || '');
      setCompany(existingExp.company || '');
      setLocation(existingExp.location || '');
      setStartDate(existingExp.startDate || '');
      setEndDate(existingExp.endDate || '');
      setCurrent(existingExp.current || false);
      setDescription(existingExp.description || '');
    }
  }, [existingExp]);

  const handleSave = () => {
    if (!title.trim() || !company.trim()) {
      Alert.alert('Error', 'Title and Company are required');
      return;
    }
    const newExp = { title: title.trim(), company: company.trim(), location: location.trim(), startDate: startDate.trim(), endDate: current ? 'Present' : endDate.trim(), current, description: description.trim() };
    const currentExperience = resume?.experience || [];
    let updatedExperience;
    if (isNew) {
      updatedExperience = [...currentExperience, newExp];
    } else {
      updatedExperience = currentExperience.map((e, i) => i === expIndex ? newExp : e);
    }
    updateResume(resumeId!, { experience: updatedExperience });
    router.back();
  };

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <Stack.Screen options={{ title: isNew ? 'Add Experience' : 'Edit Experience', headerShown: true }} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView style={styles.scrollView} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 100 }]}>
          <Text style={[styles.label, { color: textColor }]}>Job Title <Text style={{ color: '#EF4444' }}>*</Text></Text>
          <TextInput style={[styles.input, { color: textColor, borderColor, backgroundColor: cardColor }]} value={title} onChangeText={setTitle} placeholder="e.g. Software Engineer" placeholderTextColor={mutedColor} />

          <Text style={[styles.label, { color: textColor }]}>Company <Text style={{ color: '#EF4444' }}>*</Text></Text>
          <TextInput style={[styles.input, { color: textColor, borderColor, backgroundColor: cardColor }]} value={company} onChangeText={setCompany} placeholder="e.g. Google" placeholderTextColor={mutedColor} />

          <Text style={[styles.label, { color: textColor }]}>Location</Text>
          <TextInput style={[styles.input, { color: textColor, borderColor, backgroundColor: cardColor }]} value={location} onChangeText={setLocation} placeholder="e.g. San Francisco, CA" placeholderTextColor={mutedColor} />

          <View style={styles.row}>
            <View style={styles.halfField}>
              <Text style={[styles.label, { color: textColor }]}>Start Date</Text>
              <TextInput style={[styles.input, { color: textColor, borderColor, backgroundColor: cardColor }]} value={startDate} onChangeText={setStartDate} placeholder="MM/YYYY" placeholderTextColor={mutedColor} />
            </View>
            <View style={styles.halfField}>
              <Text style={[styles.label, { color: textColor }]}>End Date</Text>
              <TextInput style={[styles.input, { color: textColor, borderColor, backgroundColor: cardColor }]} value={endDate} onChangeText={setEndDate} placeholder={current ? 'Present' : 'MM/YYYY'} placeholderTextColor={mutedColor} editable={!current} />
            </View>
          </View>

          <TouchableOpacity style={styles.checkboxRow} onPress={() => setCurrent(!current)}>
            <Ionicons name={current ? 'checkbox' : 'square-outline'} size={24} color={primaryColor} />
            <Text style={[styles.checkboxLabel, { color: textColor }]}>I currently work here</Text>
          </TouchableOpacity>

          <Text style={[styles.label, { color: textColor }]}>Description</Text>
          <TextInput style={[styles.textArea, { color: textColor, borderColor, backgroundColor: cardColor }]} value={description} onChangeText={setDescription} placeholder="Describe your responsibilities and achievements..." placeholderTextColor={mutedColor} multiline numberOfLines={5} textAlignVertical="top" />
        </ScrollView>

        <View style={[styles.bottomButtons, { backgroundColor, paddingBottom: insets.bottom + 16 }]}>
          <TouchableOpacity style={[styles.cancelBtn, { borderColor }]} onPress={() => router.back()}>
            <Text style={[styles.cancelBtnText, { color: textColor }]}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.saveBtn, { backgroundColor: primaryColor }]} onPress={handleSave}>
            <Text style={styles.saveBtnText}>Save</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollView: { flex: 1 },
  content: { padding: 16 },
  label: { fontSize: 14, fontWeight: '600', marginBottom: 6, marginTop: 16 },
  input: { fontSize: 15, borderWidth: 1, borderRadius: 10, padding: 14 },
  textArea: { fontSize: 15, borderWidth: 1, borderRadius: 10, padding: 14, minHeight: 120 },
  row: { flexDirection: 'row', gap: 12 },
  halfField: { flex: 1 },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16, marginBottom: 8 },
  checkboxLabel: { fontSize: 15 },
  bottomButtons: { flexDirection: 'row', gap: 12, padding: 16, borderTopWidth: 1, borderTopColor: '#E5E5E5' },
  cancelBtn: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 14, borderRadius: 10, borderWidth: 1 },
  cancelBtnText: { fontSize: 16, fontWeight: '600' },
  saveBtn: { flex: 2, alignItems: 'center', justifyContent: 'center', paddingVertical: 14, borderRadius: 10 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});

