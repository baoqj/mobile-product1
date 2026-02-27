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

export default function EditResumeScreen() {
  const { resumeId } = useLocalSearchParams<{ resumeId: string }>();
  const { resumes, setCurrentResume, deleteResume, updateResume, setPendingMyJobsTab } = useResumeStore();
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

  // 可编辑字段 - 类型与 Resume store 保持一致
  const [positionApplied, setPositionApplied] = useState('');
  const [personalInfo, setPersonalInfo] = useState({ name: '', email: '', phone: '', location: '' });
  const [bio, setBio] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [experience, setExperience] = useState<Array<{ title: string; company: string; location?: string; startDate: string; endDate?: string; current?: boolean; description: string; responsibilities?: string[] }>>([]);
  const [education, setEducation] = useState<Array<{ school: string; degree: string; field: string; location?: string; startDate: string; endDate?: string; current?: boolean; gpa?: string }>>([]);
  const [languages, setLanguages] = useState<Array<{ language: string; proficiency: string }>>([]);
  const [videoUri, setVideoUri] = useState('');

  // Modal 状态
  const [showAddSkillModal, setShowAddSkillModal] = useState(false);
  const [newSkill, setNewSkill] = useState('');
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const [editingLanguageIndex, setEditingLanguageIndex] = useState<number | null>(null);
  const [languageForm, setLanguageForm] = useState({ language: '', proficiency: '' });
  const [showVideoModal, setShowVideoModal] = useState(false);

  // 跟踪是否有未保存的更改
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isNavigatingAway, setIsNavigatingAway] = useState(false);
  const initialDataRef = useRef<string>('');
  const navigation = useNavigation();

  // 初始化数据 - 使用 useFocusEffect 以便从编辑页面返回时刷新数据
  const loadResumeData = useCallback(() => {
    const currentResume = resumes.find(r => r.id === resumeId);
    if (currentResume) {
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
      // 保存初始数据的快照用于比较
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

  useFocusEffect(
    useCallback(() => {
      loadResumeData();
    }, [loadResumeData])
  );

  // 检测数据变化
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

  // 处理返回按钮和页面离开
  useEffect(() => {
    const handleBeforeRemove = (e: any) => {
      // 如果没有未保存的更改或者正在导航离开（用户已确认），允许离开
      if (!hasUnsavedChanges || isNavigatingAway) {
        return;
      }
      // 阻止默认行为
      e.preventDefault();
      // 显示保存提示
      Alert.alert(
        'Unsaved Changes',
        'You have unsaved changes. Do you want to save before leaving?',
        [
          {
            text: 'Don\'t Save',
            style: 'destructive',
            onPress: () => {
              setIsNavigatingAway(true);
              navigation.dispatch(e.data.action);
            },
          },
          {
            text: 'Cancel',
            style: 'cancel',
          },
          {
            text: 'Save',
            onPress: async () => {
              await handleSaveAndLeave(e.data.action);
            },
          },
        ]
      );
    };

    const unsubscribe = navigation.addListener('beforeRemove' as any, handleBeforeRemove);
    return unsubscribe;
  }, [navigation, hasUnsavedChanges, isNavigatingAway]);

  // Android 返回按钮处理
  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      if (hasUnsavedChanges && !isNavigatingAway) {
        Alert.alert(
          'Unsaved Changes',
          'You have unsaved changes. Do you want to save before leaving?',
          [
            {
              text: 'Don\'t Save',
              style: 'destructive',
              onPress: () => {
                setIsNavigatingAway(true);
                router.back();
              },
            },
            {
              text: 'Cancel',
              style: 'cancel',
            },
            {
              text: 'Save',
              onPress: () => handleSaveOnly(),
            },
          ]
        );
        return true; // 阻止默认返回行为
      }
      return false;
    });
    return () => backHandler.remove();
  }, [hasUnsavedChanges, isNavigatingAway]);

  const navigateToMyResumes = () => {
    setIsNavigatingAway(true);
    setPendingMyJobsTab('resumes');
    router.replace('/(tabs)/my-jobs' as any);
  };

  // 保存简历（仅保存，不导航）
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
    // 更新初始数据快照，表示已保存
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

  // 处理返回按钮点击（带保存提示）
  const handleBackPress = () => {
    if (hasUnsavedChanges && !isNavigatingAway) {
      Alert.alert(
        'Unsaved Changes',
        'You have unsaved changes. Do you want to save before leaving?',
        [
          {
            text: 'Don\'t Save',
            style: 'destructive',
            onPress: () => navigateToMyResumes(),
          },
          {
            text: 'Cancel',
            style: 'cancel',
          },
          {
            text: 'Save',
            onPress: async () => {
              try {
                await saveResumeData();
                navigateToMyResumes();
              } catch (error) {
                console.error('Failed to save resume:', error);
                Alert.alert('Error', 'Failed to save resume. Please try again.');
              }
            },
          },
        ]
      );
    } else {
      navigateToMyResumes();
    }
  };

  if (!resume) {
    return (
      <View style={[styles.container, { backgroundColor }]}>
        <Stack.Screen options={{ headerTitle: 'Resume Not Found' }} />
        <View style={styles.emptyContainer}>
          <Ionicons name="document-outline" size={64} color={mutedColor} />
          <Text style={[styles.emptyText, { color: mutedColor }]}>Resume not found</Text>
          <TouchableOpacity style={[styles.backButton, { backgroundColor: primaryColor }]} onPress={navigateToMyResumes}>
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // 保存简历并显示成功提示
  const handleSave = async () => {
    setIsSaving(true);
    try {
      await saveResumeData();
      Alert.alert('Success', 'Resume saved successfully!', [
        { text: 'OK', onPress: () => navigateToMyResumes() }
      ]);
    } catch (error) {
      console.error('Failed to save resume:', error);
      Alert.alert('Error', 'Failed to save resume. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  // 仅保存（不导航，用于Android返回按钮）
  const handleSaveOnly = async () => {
    setIsSaving(true);
    try {
      await saveResumeData();
      Alert.alert('Success', 'Resume saved successfully!');
    } catch (error) {
      console.error('Failed to save resume:', error);
      Alert.alert('Error', 'Failed to save resume. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  // 保存并执行导航操作
  const handleSaveAndLeave = async (action: any) => {
    setIsSaving(true);
    try {
      await saveResumeData();
      setIsNavigatingAway(true);
      navigation.dispatch(action);
    } catch (error) {
      console.error('Failed to save resume:', error);
      Alert.alert('Error', 'Failed to save resume. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert('Delete Resume', 'Are you sure you want to delete this resume?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          try {
            await deleteResume(resumeId!);
            navigateToMyResumes();
          } catch (error) {
            console.error('Failed to delete resume:', error);
            Alert.alert('Error', 'Failed to delete resume. Please try again.');
          }
        },
      },
    ]);
  };

  // AI 生成 Bio
  const handleGenerateBio = async () => {
    const cvResumeId = resume?.cvApiResumeId;
    if (!cvResumeId) {
      Alert.alert('Error', 'No CV file associated with this resume. Please upload a CV first.');
      return;
    }
    setIsGeneratingBio(true);
    try {
      const result = await cvApiService.generateBio(cvResumeId, 'professional');
      // bio 是多语言对象，优先使用英文
      if (result.bio) {
        const newBio = result.bio.en || result.bio.zh || result.bio.fr || result.bio.es || '';
        if (newBio) setBio(newBio);
      }
    } catch (error) {
      console.error('Failed to generate bio:', error);
      Alert.alert('Error', 'Failed to generate bio. Please try again.');
    } finally {
      setIsGeneratingBio(false);
    }
  };

  // Skills 管理
  const addSkill = () => {
    if (newSkill.trim()) {
      setSkills([...skills, newSkill.trim()]);
      setNewSkill('');
      setShowAddSkillModal(false);
    }
  };
  const removeSkill = (index: number) => setSkills(skills.filter((_, i) => i !== index));

  // Experience 管理 - 跳转到编辑页面
  const openExperiencePage = (index?: number) => {
    const indexParam = index !== undefined ? index.toString() : 'new';
    router.push(`/(tabs)/post/candidate/edit-experience?resumeId=${resumeId}&index=${indexParam}` as any);
  };
  const removeExperience = (index: number) => {
    const updated = experience.filter((_, i) => i !== index);
    setExperience(updated);
    updateResume(resumeId!, { experience: updated });
  };

  // Education 管理 - 跳转到编辑页面
  const openEducationPage = (index?: number) => {
    const indexParam = index !== undefined ? index.toString() : 'new';
    router.push(`/(tabs)/post/candidate/edit-education?resumeId=${resumeId}&index=${indexParam}` as any);
  };
  const removeEducation = (index: number) => {
    const updated = education.filter((_, i) => i !== index);
    setEducation(updated);
    updateResume(resumeId!, { education: updated });
  };

  // Languages 管理
  const openLanguageModal = (index?: number) => {
    if (index !== undefined) {
      setEditingLanguageIndex(index);
      setLanguageForm({ ...languages[index] });
    } else {
      setEditingLanguageIndex(null);
      setLanguageForm({ language: '', proficiency: '' });
    }
    setShowLanguageModal(true);
  };
  const saveLanguage = () => {
    if (!languageForm.language) return;
    if (editingLanguageIndex !== null) {
      const updated = [...languages];
      updated[editingLanguageIndex] = languageForm;
      setLanguages(updated);
    } else {
      setLanguages([...languages, languageForm]);
    }
    setShowLanguageModal(false);
  };
  const removeLanguage = (index: number) => setLanguages(languages.filter((_, i) => i !== index));

  // Video 管理
  const pickVideo = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Videos, quality: 1 });
    if (!result.canceled && result.assets[0]) {
      setVideoUri(result.assets[0].uri);
      setShowVideoModal(false);
    }
  };
  const recordVideo = async () => {
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Videos, quality: 1 });
    if (!result.canceled && result.assets[0]) {
      setVideoUri(result.assets[0].uri);
      setShowVideoModal(false);
    }
  };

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
                <TouchableOpacity onPress={() => removeSkill(i)}>
                  <Ionicons name="close-circle" size={18} color={primaryColor} />
                </TouchableOpacity>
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
            <TouchableOpacity onPress={() => openExperiencePage()}>
              <Ionicons name="add-circle-outline" size={24} color={primaryColor} />
            </TouchableOpacity>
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
            <TouchableOpacity onPress={() => openEducationPage()}>
              <Ionicons name="add-circle-outline" size={24} color={primaryColor} />
            </TouchableOpacity>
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
            <TouchableOpacity onPress={() => openLanguageModal()}>
              <Ionicons name="add-circle-outline" size={24} color={primaryColor} />
            </TouchableOpacity>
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

        {/* Save Button - 在页面内容底部 */}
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
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: borderColor }]} onPress={() => { setNewSkill(''); setShowAddSkillModal(false); }}>
                <Text style={[styles.modalBtnText, { color: textColor }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: primaryColor }]} onPress={addSkill}>
                <Text style={[styles.modalBtnText, { color: '#fff' }]}>Add</Text>
              </TouchableOpacity>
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
            <TextInput style={[styles.modalInput, { color: textColor, borderColor }]} value={languageForm.proficiency} onChangeText={v => setLanguageForm(p => ({ ...p, proficiency: v }))} placeholder="Proficiency (e.g., Native, Fluent)" placeholderTextColor={mutedColor} />
            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: borderColor }]} onPress={() => setShowLanguageModal(false)}>
                <Text style={[styles.modalBtnText, { color: textColor }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: primaryColor }]} onPress={saveLanguage}>
                <Text style={[styles.modalBtnText, { color: '#fff' }]}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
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
  // Skills
  skillsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  skillTag: { flexDirection: 'row', alignItems: 'center', paddingLeft: 12, paddingRight: 4, paddingVertical: 6, borderRadius: 20, borderWidth: 1, gap: 4 },
  skillTagText: { fontSize: 14, fontWeight: '500' },
  addSkillBtn: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', justifyContent: 'center', alignItems: 'center' },
  // AI Button
  aiButton: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, gap: 4 },
  aiButtonText: { fontSize: 12, fontWeight: '600' },
  // List item editable
  listItemEditable: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#E5E5E5' },
  itemEditBtn: { padding: 8 },
  itemDeleteBtn: { padding: 8 },
  // Video
  videoPreview: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  videoThumbnail: { width: 60, height: 60, borderRadius: 8 },
  videoStatus: { fontSize: 14, fontWeight: '500' },
  videoOptionBtn: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 12, gap: 12, marginBottom: 8 },
  videoOptionText: { fontSize: 16 },
  // Save button (在页面内容底部，非固定)
  saveButton: { alignItems: 'center', justifyContent: 'center', paddingVertical: 16, borderRadius: 12 },
  saveButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  // File info
  fileInfoContainer: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 8, borderWidth: 1, gap: 8, marginBottom: 16 },
  fileInfoText: { fontSize: 14, flex: 1 },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { width: '100%', maxWidth: 400, borderRadius: 16, padding: 20, gap: 12 },
  modalTitle: { fontSize: 18, fontWeight: '600', textAlign: 'center', marginBottom: 8 },
  modalInput: { fontSize: 15, borderWidth: 1, borderRadius: 8, padding: 12 },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 8 },
  modalBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8 },
  modalBtnText: { fontSize: 15, fontWeight: '500' },
});

