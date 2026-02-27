import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, TouchableOpacity, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { router, useLocalSearchParams, Stack } from 'expo-router';
import { useResumeStore } from '@/src/store/resume-store';
import { useThemeColor } from '@/components/Themed';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function EditEducationScreen() {
  const { resumeId, index } = useLocalSearchParams<{ resumeId: string; index?: string }>();
  const { resumes, updateResume } = useResumeStore();
  const insets = useSafeAreaInsets();
  const isNew = index === undefined || index === 'new';
  const eduIndex = isNew ? -1 : parseInt(index, 10);

  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const primaryColor = useThemeColor({}, 'tint');
  const cardColor = useThemeColor({}, 'card');
  const borderColor = useThemeColor({}, 'border');
  const mutedColor = useThemeColor({}, 'mutedText');

  const resume = resumes.find(r => r.id === resumeId);
  const existingEdu = !isNew && resume?.education?.[eduIndex];

  const [school, setSchool] = useState('');
  const [degree, setDegree] = useState('');
  const [field, setField] = useState('');
  const [location, setLocation] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [current, setCurrent] = useState(false);
  const [gpa, setGpa] = useState('');

  useEffect(() => {
    if (existingEdu) {
      setSchool(existingEdu.school || '');
      setDegree(existingEdu.degree || '');
      setField(existingEdu.field || '');
      setLocation(existingEdu.location || '');
      setStartDate(existingEdu.startDate || '');
      setEndDate(existingEdu.endDate || '');
      setCurrent(existingEdu.current || false);
      setGpa(existingEdu.gpa || '');
    }
  }, [existingEdu]);

  const handleSave = () => {
    if (!school.trim() || !degree.trim()) {
      Alert.alert('Error', 'School and Degree are required');
      return;
    }
    const newEdu = { school: school.trim(), degree: degree.trim(), field: field.trim(), location: location.trim(), startDate: startDate.trim(), endDate: current ? 'Present' : endDate.trim(), current, gpa: gpa.trim() };
    const currentEducation = resume?.education || [];
    let updatedEducation;
    if (isNew) {
      updatedEducation = [...currentEducation, newEdu];
    } else {
      updatedEducation = currentEducation.map((e, i) => i === eduIndex ? newEdu : e);
    }
    updateResume(resumeId!, { education: updatedEducation });
    router.back();
  };

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <Stack.Screen options={{ title: isNew ? 'Add Education' : 'Edit Education', headerShown: true }} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView style={styles.scrollView} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 100 }]}>
          <Text style={[styles.label, { color: textColor }]}>School / University <Text style={{ color: '#EF4444' }}>*</Text></Text>
          <TextInput style={[styles.input, { color: textColor, borderColor, backgroundColor: cardColor }]} value={school} onChangeText={setSchool} placeholder="e.g. Stanford University" placeholderTextColor={mutedColor} />

          <Text style={[styles.label, { color: textColor }]}>Degree <Text style={{ color: '#EF4444' }}>*</Text></Text>
          <TextInput style={[styles.input, { color: textColor, borderColor, backgroundColor: cardColor }]} value={degree} onChangeText={setDegree} placeholder="e.g. Bachelor of Science" placeholderTextColor={mutedColor} />

          <Text style={[styles.label, { color: textColor }]}>Field of Study</Text>
          <TextInput style={[styles.input, { color: textColor, borderColor, backgroundColor: cardColor }]} value={field} onChangeText={setField} placeholder="e.g. Computer Science" placeholderTextColor={mutedColor} />

          <Text style={[styles.label, { color: textColor }]}>Location</Text>
          <TextInput style={[styles.input, { color: textColor, borderColor, backgroundColor: cardColor }]} value={location} onChangeText={setLocation} placeholder="e.g. Stanford, CA" placeholderTextColor={mutedColor} />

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
            <Text style={[styles.checkboxLabel, { color: textColor }]}>I'm currently studying here</Text>
          </TouchableOpacity>

          <Text style={[styles.label, { color: textColor }]}>GPA (Optional)</Text>
          <TextInput style={[styles.input, { color: textColor, borderColor, backgroundColor: cardColor }]} value={gpa} onChangeText={setGpa} placeholder="e.g. 3.8/4.0" placeholderTextColor={mutedColor} />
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

