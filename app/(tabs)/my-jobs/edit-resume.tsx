import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  BackHandler,
} from 'react-native';
import { router, useLocalSearchParams, Stack, useFocusEffect, useNavigation } from 'expo-router';
import { useResumeStore } from '@/src/store/resume-store';
import { useThemeColor } from '@/components/Themed';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Video, ResizeMode } from 'expo-av';
import { cvApiService } from '@/src/services/cv-api';
import { generateCandidateBio } from '@/src/services/groq-ai';

export default function EditResumeScreen() {
  const { resumeId } = useLocalSearchParams<{ resumeId: string }>();
  const { resumes, setCurrentResume, deleteResume, updateResume } = useResumeStore();
  const insets = useSafeAreaInsets();
  const videoRef = useRef<Video>(null);

  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const primaryColor = useThemeColor({}, 'tint');
  const cardColor = useThemeColor({}, 'card');
  const borderColor = useThemeColor({}, 'border');
  const mutedColor = useThemeColor({}, 'mutedText');
  const errorColor = '#EF4444';

  const resume = resumes.find(r => r.id === resumeId);
  const [isSaving, setIsSaving] = useState(false);
  const [isGeneratingBio, setIsGeneratingBio] = useState(false);

  // Editable fields
  const [positionApplied, setPositionApplied] = useState('');
  const [personalInfo, setPersonalInfo] = useState({ name: '', email: '', phone: '', location: '' });
  const [bio, setBio] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [experience, setExperience] = useState<Array<{ title: string; company: string; location?: string; startDate: string; endDate?: string; current?: boolean; description: string; responsibilities?: string[] }>>([]);
  const [education, setEducation] = useState<Array<{ school: string; degree: string; field: string; location?: string; startDate: string; endDate?: string; current?: boolean; gpa?: string }>>([]);
  const [languages, setLanguages] = useState<Array<{ language: string; proficiency: string }>>([]);
  const [videoUri, setVideoUri] = useState('');

  // Modal states
  const [showAddSkillModal, setShowAddSkillModal] = useState(false);
  const [newSkill, setNewSkill] = useState('');
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const [editingLanguageIndex, setEditingLanguageIndex] = useState<number | null>(null);
  const [languageForm, setLanguageForm] = useState({ language: '', proficiency: '' });
  const [showProficiencyModal, setShowProficiencyModal] = useState(false);
  const [showVideoModal, setShowVideoModal] = useState(false);

  // Proficiency levels (matching step4-languages.tsx)
  const PROFICIENCY_LEVELS = [
    { key: 'native', label: 'Native' },
    { key: 'fluent', label: 'Fluent' },
    { key: 'advanced', label: 'Advanced' },
    { key: 'intermediate', label: 'Intermediate' },
    { key: 'beginner', label: 'Beginner' },
  ];

  const getProficiencyLabel = (key: string) => {
    const level = PROFICIENCY_LEVELS.find(l => l.key === key.toLowerCase());
    return level ? level.label : key;
  };

  // Unsaved changes tracking
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isNavigatingAway, setIsNavigatingAway] = useState(false);
  const initialDataRef = useRef<string>('');
  const navigation = useNavigation();

  // Load resume data
  const loadResumeData = useCallback(() => {
    const currentResume = resumes.find(r => r.id === resumeId);
    console.log('[EditResume] Loading resume data:', resumeId, currentResume ? 'found' : 'not found');
    if (currentResume) {
      console.log('[EditResume] Resume data:', JSON.stringify({
        positionApplied: currentResume.positionApplied,
        personalInfo: currentResume.personalInfo,
        languages: currentResume.languages,
        cvApiResumeId: currentResume.cvApiResumeId,
      }, null, 2));
      setCurrentResume(currentResume);
      setPositionApplied(currentResume.positionApplied || '');
      setPersonalInfo({
        name: currentResume.personalInfo?.name || '',
        email: currentResume.personalInfo?.email || '',
        phone: currentResume.personalInfo?.phone || '',
        location: currentResume.personalInfo?.location || '',
      });
      setBio(currentResume.bio || '');
      setSkills(currentResume.skills || []);
      setExperience(currentResume.experience || []);
      setEducation(currentResume.education || []);
      setLanguages(currentResume.languages || []);
      setVideoUri(currentResume.videoUri || '');
      initialDataRef.current = JSON.stringify({
        positionApplied: currentResume.positionApplied || '',
        personalInfo: {
          name: currentResume.personalInfo?.name || '',
          email: currentResume.personalInfo?.email || '',
          phone: currentResume.personalInfo?.phone || '',
          location: currentResume.personalInfo?.location || '',
        },
        bio: currentResume.bio || '',
        skills: currentResume.skills || [],
        languages: currentResume.languages || [],
        videoUri: currentResume.videoUri || '',
      });
      setHasUnsavedChanges(false);
    }
  }, [resumeId, resumes]);

  // Load data on initial mount
  useEffect(() => {
    loadResumeData();
  }, [resumeId]);

  // Reload data when screen gains focus (e.g., returning from edit-experience/edit-education)
  useFocusEffect(
    useCallback(() => {
      loadResumeData();
    }, [loadResumeData])
  );

  // Detect data changes
  useEffect(() => {
    if (!initialDataRef.current) return;
    const currentData = JSON.stringify({
      positionApplied,
      personalInfo,
      bio,
      skills,
      languages,
      videoUri,
    });
    setHasUnsavedChanges(currentData !== initialDataRef.current);
  }, [positionApplied, personalInfo, bio, skills, languages, videoUri]);

  // Navigate back to My Jobs (My Resumes tab)
  const navigateBack = () => {
    setIsNavigatingAway(true);
    router.back();
  };

  // Save resume data
  const saveResumeData = async () => {
    if (!resumeId) return;
    updateResume(resumeId, {
      positionApplied,
      title: positionApplied || 'My Resume',
      personalInfo,
      bio,
      skills,
      experience,
      education,
      languages,
      videoUri,
      status: 'saved',
      updatedAt: new Date().toISOString(),
    });
    initialDataRef.current = JSON.stringify({
      positionApplied,
      personalInfo,
      bio,
      skills,
      languages,
      videoUri,
    });
    setHasUnsavedChanges(false);
  };

  // Handle back button press with save prompt
  const handleBackPress = () => {
    if (hasUnsavedChanges && !isNavigatingAway) {
      Alert.alert('Unsaved Changes', 'You have unsaved changes. Do you want to save before leaving?', [
        { text: "Don't Save", style: 'destructive', onPress: navigateBack },
        { text: 'Cancel', style: 'cancel' },
        { text: 'Save', onPress: async () => { await saveResumeData(); navigateBack(); } },
      ]);
    } else {
      navigateBack();
    }
  };

  // Handle beforeRemove event
  useEffect(() => {
    const handleBeforeRemove = (e: any) => {
      if (!hasUnsavedChanges || isNavigatingAway) return;
      e.preventDefault();
      Alert.alert('Unsaved Changes', 'You have unsaved changes. Do you want to save before leaving?', [
        { text: "Don't Save", style: 'destructive', onPress: () => { setIsNavigatingAway(true); navigation.dispatch(e.data.action); } },
        { text: 'Cancel', style: 'cancel' },
        { text: 'Save', onPress: async () => { await saveResumeData(); setIsNavigatingAway(true); navigation.dispatch(e.data.action); } },
      ]);
    };
    const unsubscribe = navigation.addListener('beforeRemove' as any, handleBeforeRemove);
    return unsubscribe;
  }, [navigation, hasUnsavedChanges, isNavigatingAway]);

  // Android back button
  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      if (hasUnsavedChanges && !isNavigatingAway) {
        handleBackPress();
        return true;
      }
      return false;
    });
    return () => backHandler.remove();
  }, [hasUnsavedChanges, isNavigatingAway]);

  // Handle save
  const handleSave = async () => {
    setIsSaving(true);
    try {
      await saveResumeData();
      Alert.alert('Success', 'Resume saved successfully!', [{ text: 'OK', onPress: navigateBack }]);
    } catch (error) {
      Alert.alert('Error', 'Failed to save resume. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  // Handle delete
  const handleDelete = () => {
    Alert.alert('Delete Resume', 'Are you sure you want to delete this resume?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await deleteResume(resumeId!); navigateBack(); } },
    ]);
  };

  // AI generate bio
  const handleGenerateBio = async () => {
    setIsGeneratingBio(true);
    try {
      // First try using CV API if cvApiResumeId exists
      const cvResumeId = resume?.cvApiResumeId;
      if (cvResumeId) {
        console.log('[EditResume] Generating bio using CV API:', cvResumeId);
        const result = await cvApiService.generateBio(cvResumeId, 'professional');
        if (result.bio) {
          const newBio = result.bio.en || result.bio.zh || result.bio.fr || result.bio.es || '';
          if (newBio) {
            setBio(newBio);
            return;
          }
        }
      }

      // Fallback: use local Groq API with resume data
      console.log('[EditResume] Generating bio using local Groq API');
      const generatedBio = await generateCandidateBio({
        name: personalInfo.name,
        positionApplied,
        skills,
        experience,
        education,
        language: 'en',
      });
      if (generatedBio) {
        setBio(generatedBio);
      } else {
        Alert.alert('Error', 'Failed to generate bio. Please try again.');
      }
    } catch (error) {
      console.error('[EditResume] Bio generation error:', error);
      // Try local generation as fallback
      try {
        const generatedBio = await generateCandidateBio({
          name: personalInfo.name,
          positionApplied,
          skills,
          experience,
          education,
          language: 'en',
        });
        if (generatedBio) {
          setBio(generatedBio);
        } else {
          Alert.alert('Error', 'Failed to generate bio.');
        }
      } catch (fallbackError) {
        Alert.alert('Error', 'Failed to generate bio. Please try again later.');
      }
    } finally {
      setIsGeneratingBio(false);
    }
  };

  // Skills management
  const addSkill = () => { if (newSkill.trim()) { setSkills([...skills, newSkill.trim()]); setNewSkill(''); setShowAddSkillModal(false); } };
  const removeSkill = (index: number) => setSkills(skills.filter((_, i) => i !== index));

  // Experience - navigate to my-jobs edit page
  const openExperiencePage = (index?: number) => {
    const indexParam = index !== undefined ? index.toString() : 'new';
    router.push(`/(tabs)/my-jobs/edit-experience?resumeId=${resumeId}&index=${indexParam}` as any);
  };
  const removeExperience = (index: number) => {
    const updated = experience.filter((_, i) => i !== index);
    setExperience(updated);
    updateResume(resumeId!, { experience: updated });
  };

  // Education - navigate to my-jobs edit page
  const openEducationPage = (index?: number) => {
    const indexParam = index !== undefined ? index.toString() : 'new';
    router.push(`/(tabs)/my-jobs/edit-education?resumeId=${resumeId}&index=${indexParam}` as any);
  };
  const removeEducation = (index: number) => {
    const updated = education.filter((_, i) => i !== index);
    setEducation(updated);
    updateResume(resumeId!, { education: updated });
  };

  // Languages management
  const openLanguageModal = (index?: number) => {
    if (index !== undefined) { setEditingLanguageIndex(index); setLanguageForm({ ...languages[index] }); }
    else { setEditingLanguageIndex(null); setLanguageForm({ language: '', proficiency: '' }); }
    setShowLanguageModal(true);
  };
  const saveLanguage = () => {
    if (!languageForm.language) return;
    if (editingLanguageIndex !== null) { const updated = [...languages]; updated[editingLanguageIndex] = languageForm; setLanguages(updated); }
    else { setLanguages([...languages, languageForm]); }
    setShowLanguageModal(false);
  };
  const removeLanguage = (index: number) => setLanguages(languages.filter((_, i) => i !== index));

  // Video management
  const pickVideo = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Videos, quality: 1 });
    if (!result.canceled && result.assets[0]) { setVideoUri(result.assets[0].uri); setShowVideoModal(false); }
  };
  const recordVideo = async () => {
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Videos, quality: 1 });
    if (!result.canceled && result.assets[0]) { setVideoUri(result.assets[0].uri); setShowVideoModal(false); }
  };

  if (!resume) {
    return (
      <View style={[styles.container, { backgroundColor }]}>
        <Stack.Screen options={{ headerTitle: 'Resume Not Found' }} />
        <View style={styles.emptyContainer}>
          <Ionicons name="document-outline" size={64} color={mutedColor} />
          <Text style={[styles.emptyText, { color: mutedColor }]}>Resume not found</Text>
          <TouchableOpacity style={[styles.backButton, { backgroundColor: primaryColor }]} onPress={navigateBack}>
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <Stack.Screen
        options={{
          headerTitle: positionApplied || resume.positionApplied || 'Edit Resume',
          headerBackVisible: false,
          headerLeft: () => (
            <TouchableOpacity onPress={handleBackPress} style={{ marginLeft: 8, flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="chevron-back" size={28} color={primaryColor} />
              <Text style={{ color: primaryColor, fontSize: 17 }}>Back</Text>
            </TouchableOpacity>
          ),
          headerRight: () => (
            <TouchableOpacity onPress={handleDelete} style={{ marginRight: 16 }}>
              <Ionicons name="trash-outline" size={24} color="#FF3B30" />
            </TouchableOpacity>
          ),
          gestureEnabled: false,
        }}
      />

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Status Badge */}
        <View style={[styles.statusContainer, { backgroundColor: cardColor }]}>
          <View style={[styles.statusBadge, { backgroundColor: resume.status === 'saved' ? '#4CAF50' : resume.status === 'published' ? '#2196F3' : '#FF9800' }]}>
            <Text style={styles.statusText}>{resume.status.toUpperCase()}</Text>
          </View>
          <Text style={[styles.dateText, { color: mutedColor }]}>Updated: {new Date(resume.updatedAt).toLocaleDateString()}</Text>
        </View>

        {/* Position Applied */}
        <View style={[styles.section, { backgroundColor: cardColor, borderColor }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="briefcase-outline" size={20} color={primaryColor} />
            <Text style={[styles.sectionTitle, { color: primaryColor }]}>Position Applied<Text style={{ color: errorColor }}> *</Text></Text>
          </View>
          <TextInput style={[styles.editableInput, { color: textColor, borderColor }]} value={positionApplied} onChangeText={setPositionApplied} placeholder="Enter position..." placeholderTextColor={mutedColor} />
        </View>

        {/* Personal Info */}
        <View style={[styles.section, { backgroundColor: cardColor, borderColor }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="person-outline" size={20} color={primaryColor} />
            <Text style={[styles.sectionTitle, { color: primaryColor }]}>Personal Information</Text>
          </View>
          <Text style={[styles.inputLabel, { color: mutedColor }]}>Name<Text style={{ color: errorColor }}> *</Text></Text>
          <TextInput style={[styles.editableInput, { color: textColor, borderColor }]} value={personalInfo.name} onChangeText={v => setPersonalInfo(p => ({ ...p, name: v }))} placeholder="Full name" placeholderTextColor={mutedColor} />
          <Text style={[styles.inputLabel, { color: mutedColor }]}>Email<Text style={{ color: errorColor }}> *</Text></Text>
          <TextInput style={[styles.editableInput, { color: textColor, borderColor }]} value={personalInfo.email} onChangeText={v => setPersonalInfo(p => ({ ...p, email: v }))} placeholder="Email" placeholderTextColor={mutedColor} keyboardType="email-address" />
          <Text style={[styles.inputLabel, { color: mutedColor }]}>Phone<Text style={{ color: errorColor }}> *</Text></Text>
          <TextInput style={[styles.editableInput, { color: textColor, borderColor }]} value={personalInfo.phone} onChangeText={v => setPersonalInfo(p => ({ ...p, phone: v }))} placeholder="Phone" placeholderTextColor={mutedColor} keyboardType="phone-pad" />
          <Text style={[styles.inputLabel, { color: mutedColor }]}>Location<Text style={{ color: errorColor }}> *</Text></Text>
          <TextInput style={[styles.editableInput, { color: textColor, borderColor }]} value={personalInfo.location} onChangeText={v => setPersonalInfo(p => ({ ...p, location: v }))} placeholder="City, Country" placeholderTextColor={mutedColor} />
        </View>

        {/* Skills */}
        <View style={[styles.section, { backgroundColor: cardColor, borderColor }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="code-slash-outline" size={20} color={primaryColor} />
            <Text style={[styles.sectionTitle, { color: primaryColor }]}>Skills</Text>
          </View>
          <View style={styles.skillsContainer}>
            {skills.map((skill, i) => (
              <View key={i} style={[styles.skillTag, { backgroundColor: primaryColor + '20', borderColor: primaryColor }]}>
                <Text style={[styles.skillTagText, { color: primaryColor }]}>{skill}</Text>
                <TouchableOpacity onPress={() => removeSkill(i)}><Ionicons name="close-circle" size={18} color={primaryColor} /></TouchableOpacity>
              </View>
            ))}
            <TouchableOpacity style={[styles.addSkillBtn, { borderColor: primaryColor }]} onPress={() => setShowAddSkillModal(true)}>
              <Ionicons name="add" size={20} color={primaryColor} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Bio */}
        <View style={[styles.section, { backgroundColor: cardColor, borderColor }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="document-text-outline" size={20} color={primaryColor} />
            <Text style={[styles.sectionTitle, { color: primaryColor }]}>Bio</Text>
            <TouchableOpacity style={[styles.aiButton, { backgroundColor: primaryColor + '20' }]} onPress={handleGenerateBio} disabled={isGeneratingBio}>
              {isGeneratingBio ? <ActivityIndicator size="small" color={primaryColor} /> : <><Ionicons name="sparkles" size={14} color={primaryColor} /><Text style={[styles.aiButtonText, { color: primaryColor }]}>AI</Text></>}
            </TouchableOpacity>
          </View>
          <TextInput style={[styles.editableInput, { color: textColor, borderColor, minHeight: 100 }]} value={bio} onChangeText={setBio} multiline placeholder="Write a brief bio..." placeholderTextColor={mutedColor} />
        </View>

        {/* Experience */}
        <View style={[styles.section, { backgroundColor: cardColor, borderColor }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="briefcase-outline" size={20} color={primaryColor} />
            <Text style={[styles.sectionTitle, { color: primaryColor }]}>Experience<Text style={{ color: errorColor }}> *</Text></Text>
            <TouchableOpacity onPress={() => openExperiencePage()}><Ionicons name="add-circle-outline" size={24} color={primaryColor} /></TouchableOpacity>
          </View>
          {experience.length > 0 ? experience.map((exp, i) => (
            <View key={i} style={styles.listItemEditable}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.itemTitle, { color: textColor }]}>{exp.title}</Text>
                <Text style={[styles.itemSubtitle, { color: mutedColor }]}>{exp.company} • {exp.startDate} - {exp.endDate || 'Present'}</Text>
              </View>
              <TouchableOpacity style={styles.itemEditBtn} onPress={() => openExperiencePage(i)}><Ionicons name="pencil" size={18} color={primaryColor} /></TouchableOpacity>
              <TouchableOpacity style={styles.itemDeleteBtn} onPress={() => removeExperience(i)}><Ionicons name="trash-outline" size={18} color={errorColor} /></TouchableOpacity>
            </View>
          )) : <Text style={[styles.emptyHint, { color: mutedColor }]}>Tap + to add experience</Text>}
        </View>

        {/* Education */}
        <View style={[styles.section, { backgroundColor: cardColor, borderColor }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="school-outline" size={20} color={primaryColor} />
            <Text style={[styles.sectionTitle, { color: primaryColor }]}>Education<Text style={{ color: errorColor }}> *</Text></Text>
            <TouchableOpacity onPress={() => openEducationPage()}><Ionicons name="add-circle-outline" size={24} color={primaryColor} /></TouchableOpacity>
          </View>
          {education.length > 0 ? education.map((edu, i) => (
            <View key={i} style={styles.listItemEditable}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.itemTitle, { color: textColor }]}>{edu.degree} in {edu.field}</Text>
                <Text style={[styles.itemSubtitle, { color: mutedColor }]}>{edu.school} • {edu.startDate} - {edu.endDate || 'Present'}</Text>
              </View>
              <TouchableOpacity style={styles.itemEditBtn} onPress={() => openEducationPage(i)}><Ionicons name="pencil" size={18} color={primaryColor} /></TouchableOpacity>
              <TouchableOpacity style={styles.itemDeleteBtn} onPress={() => removeEducation(i)}><Ionicons name="trash-outline" size={18} color={errorColor} /></TouchableOpacity>
            </View>
          )) : <Text style={[styles.emptyHint, { color: mutedColor }]}>Tap + to add education</Text>}
        </View>

        {/* Languages */}
        <View style={[styles.section, { backgroundColor: cardColor, borderColor }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="language-outline" size={20} color={primaryColor} />
            <Text style={[styles.sectionTitle, { color: primaryColor }]}>Languages</Text>
            <TouchableOpacity onPress={() => openLanguageModal()}><Ionicons name="add-circle-outline" size={24} color={primaryColor} /></TouchableOpacity>
          </View>
          {languages.length > 0 ? languages.map((lang, i) => (
            <View key={i} style={styles.listItemEditable}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.itemTitle, { color: textColor }]}>{lang.language}</Text>
                <Text style={[styles.itemSubtitle, { color: mutedColor }]}>{lang.proficiency}</Text>
              </View>
              <TouchableOpacity style={styles.itemEditBtn} onPress={() => openLanguageModal(i)}><Ionicons name="pencil" size={18} color={primaryColor} /></TouchableOpacity>
              <TouchableOpacity style={styles.itemDeleteBtn} onPress={() => removeLanguage(i)}><Ionicons name="trash-outline" size={18} color={errorColor} /></TouchableOpacity>
            </View>
          )) : <Text style={[styles.emptyHint, { color: mutedColor }]}>Tap + to add language</Text>}
        </View>

        {/* Video */}
        <TouchableOpacity style={[styles.section, { backgroundColor: cardColor, borderColor }]} onPress={() => setShowVideoModal(true)}>
          <View style={styles.sectionHeader}>
            <Ionicons name="videocam-outline" size={20} color={primaryColor} />
            <Text style={[styles.sectionTitle, { color: primaryColor }]}>Video</Text>
            <Ionicons name="chevron-forward" size={20} color={mutedColor} />
          </View>
          {videoUri ? (
            <View style={styles.videoPreview}>
              <Video ref={videoRef} source={{ uri: videoUri }} style={styles.videoThumbnail} resizeMode={ResizeMode.COVER} shouldPlay={false} />
              <Text style={[styles.videoStatus, { color: primaryColor }]}>Video uploaded ✓</Text>
            </View>
          ) : (
            <Text style={[styles.emptyHint, { color: mutedColor }]}>Tap to upload or record video</Text>
          )}
        </TouchableOpacity>

        {/* File Info */}
        {resume.fileName && (
          <View style={[styles.fileInfoContainer, { backgroundColor: cardColor, borderColor }]}>
            <Ionicons name="document-attach-outline" size={20} color={mutedColor} />
            <Text style={[styles.fileInfoText, { color: textColor }]}>{resume.fileName}</Text>
          </View>
        )}

        {/* Save Button */}
        <TouchableOpacity style={[styles.saveButton, { backgroundColor: primaryColor, marginTop: 16, marginBottom: insets.bottom + 24 }]} onPress={handleSave} disabled={isSaving}>
          {isSaving ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.saveButtonText}>Save</Text>}
        </TouchableOpacity>
      </ScrollView>

      {/* Add Skill Modal */}
      <Modal visible={showAddSkillModal} transparent animationType="fade" onRequestClose={() => setShowAddSkillModal(false)}>
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={[styles.modalContent, { backgroundColor: cardColor }]}>
            <Text style={[styles.modalTitle, { color: textColor }]}>Add Skill</Text>
            <TextInput style={[styles.modalInput, { color: textColor, borderColor }]} value={newSkill} onChangeText={setNewSkill} placeholder="Enter skill name..." placeholderTextColor={mutedColor} autoFocus />
            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: borderColor }]} onPress={() => { setNewSkill(''); setShowAddSkillModal(false); }}><Text style={[styles.modalBtnText, { color: textColor }]}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: primaryColor }]} onPress={addSkill}><Text style={[styles.modalBtnText, { color: '#fff' }]}>Add</Text></TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Language Modal */}
      <Modal visible={showLanguageModal} transparent animationType="slide" onRequestClose={() => setShowLanguageModal(false)}>
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={[styles.modalContent, { backgroundColor: cardColor }]}>
            <Text style={[styles.modalTitle, { color: textColor }]}>{editingLanguageIndex !== null ? 'Edit' : 'Add'} Language</Text>
            <TextInput style={[styles.modalInput, { color: textColor, borderColor }]} value={languageForm.language} onChangeText={v => setLanguageForm(p => ({ ...p, language: v }))} placeholder="Language *" placeholderTextColor={mutedColor} />
            {/* Proficiency Level Selection - Dropdown style */}
            <Text style={[styles.inputLabel, { color: mutedColor, marginTop: 12 }]}>Proficiency Level</Text>
            <TouchableOpacity
              style={[styles.selectButton, { backgroundColor, borderColor }]}
              onPress={() => setShowProficiencyModal(true)}
            >
              <Text style={[styles.selectButtonText, { color: languageForm.proficiency ? textColor : mutedColor }]}>
                {languageForm.proficiency ? getProficiencyLabel(languageForm.proficiency) : 'Select proficiency level'}
              </Text>
              <Ionicons name="chevron-down" size={20} color={textColor} />
            </TouchableOpacity>
            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: borderColor }]} onPress={() => setShowLanguageModal(false)}><Text style={[styles.modalBtnText, { color: textColor }]}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: primaryColor }]} onPress={saveLanguage}><Text style={[styles.modalBtnText, { color: '#fff' }]}>Save</Text></TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Proficiency Selection Modal */}
      <Modal visible={showProficiencyModal} transparent animationType="slide" onRequestClose={() => setShowProficiencyModal(false)}>
        <View style={styles.proficiencyModalOverlay}>
          <View style={[styles.proficiencyModalContent, { backgroundColor: cardColor }]}>
            <Text style={[styles.modalTitle, { color: textColor }]}>Select Proficiency</Text>
            {PROFICIENCY_LEVELS.map((level) => (
              <TouchableOpacity
                key={level.key}
                style={[styles.proficiencyModalOption, { borderColor }]}
                onPress={() => {
                  setLanguageForm(p => ({ ...p, proficiency: level.key }));
                  setShowProficiencyModal(false);
                }}
              >
                <Text style={[styles.proficiencyModalOptionText, { color: textColor }]}>{level.label}</Text>
                {languageForm.proficiency === level.key && (
                  <Ionicons name="checkmark" size={20} color={primaryColor} />
                )}
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={[styles.proficiencyModalCancelButton, { borderColor }]}
              onPress={() => setShowProficiencyModal(false)}
            >
              <Text style={[styles.proficiencyModalCancelText, { color: textColor }]}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Video Modal */}
      <Modal visible={showVideoModal} transparent animationType="slide" onRequestClose={() => setShowVideoModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: cardColor }]}>
            <Text style={[styles.modalTitle, { color: textColor }]}>Add Video</Text>
            <TouchableOpacity style={[styles.videoOptionBtn, { backgroundColor: primaryColor + '20' }]} onPress={pickVideo}>
              <Ionicons name="images-outline" size={24} color={primaryColor} />
              <Text style={[styles.videoOptionText, { color: textColor }]}>Choose from Gallery</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.videoOptionBtn, { backgroundColor: primaryColor + '20' }]} onPress={recordVideo}>
              <Ionicons name="videocam-outline" size={24} color={primaryColor} />
              <Text style={[styles.videoOptionText, { color: textColor }]}>Record Video</Text>
            </TouchableOpacity>
            {videoUri && (
              <TouchableOpacity style={[styles.videoOptionBtn, { backgroundColor: errorColor + '20' }]} onPress={() => { setVideoUri(''); setShowVideoModal(false); }}>
                <Ionicons name="trash-outline" size={24} color={errorColor} />
                <Text style={[styles.videoOptionText, { color: errorColor }]}>Remove Video</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={[styles.modalBtn, { backgroundColor: borderColor, alignSelf: 'center', marginTop: 8 }]} onPress={() => setShowVideoModal(false)}>
              <Text style={[styles.modalBtnText, { color: textColor }]}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollView: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 120 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  emptyText: { fontSize: 18, marginTop: 16, marginBottom: 24 },
  backButton: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 8 },
  backButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  statusContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderRadius: 12, marginBottom: 16 },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
  statusText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  dateText: { fontSize: 14 },
  section: { padding: 16, borderRadius: 12, marginBottom: 16, borderWidth: 1 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '700', flex: 1 },
  itemTitle: { fontSize: 15, fontWeight: '600' },
  itemSubtitle: { fontSize: 13, marginTop: 2 },
  emptyHint: { fontSize: 14, fontStyle: 'italic' },
  inputLabel: { fontSize: 13, marginBottom: 4, marginTop: 12 },
  editableInput: { fontSize: 15, borderWidth: 1, borderRadius: 8, padding: 12, marginBottom: 4 },
  skillsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  skillTag: { flexDirection: 'row', alignItems: 'center', paddingLeft: 12, paddingRight: 4, paddingVertical: 6, borderRadius: 20, borderWidth: 1, gap: 4 },
  skillTagText: { fontSize: 14, fontWeight: '500' },
  addSkillBtn: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', justifyContent: 'center', alignItems: 'center' },
  aiButton: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, gap: 4 },
  aiButtonText: { fontSize: 12, fontWeight: '600' },
  listItemEditable: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#E5E5E5' },
  itemEditBtn: { padding: 8 },
  itemDeleteBtn: { padding: 8 },
  videoPreview: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  videoThumbnail: { width: 60, height: 60, borderRadius: 8 },
  videoStatus: { fontSize: 14, fontWeight: '500' },
  videoOptionBtn: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 12, gap: 12, marginBottom: 8 },
  videoOptionText: { fontSize: 16 },
  saveButton: { alignItems: 'center', justifyContent: 'center', paddingVertical: 16, borderRadius: 12 },
  saveButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  fileInfoContainer: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 8, borderWidth: 1, gap: 8, marginBottom: 16 },
  fileInfoText: { fontSize: 14, flex: 1 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { width: '100%', maxWidth: 400, borderRadius: 16, padding: 20, gap: 12 },
  modalTitle: { fontSize: 18, fontWeight: '600', textAlign: 'center', marginBottom: 8 },
  modalInput: { fontSize: 15, borderWidth: 1, borderRadius: 8, padding: 12 },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 8 },
  modalBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8 },
  modalBtnText: { fontSize: 15, fontWeight: '500' },
  proficiencyOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  proficiencyOption: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  proficiencyOptionText: { fontSize: 14, fontWeight: '500' },
  selectButton: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderRadius: 8, padding: 12, marginTop: 4 },
  selectButtonText: { fontSize: 16 },
  proficiencyModalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  proficiencyModalContent: { width: '100%', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingBottom: 40 },
  proficiencyModalOption: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1 },
  proficiencyModalOptionText: { fontSize: 16 },
  proficiencyModalCancelButton: { padding: 16, marginTop: 8, borderWidth: 1, borderRadius: 8 },
  proficiencyModalCancelText: { fontSize: 16, textAlign: 'center' },
});

