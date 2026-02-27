import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useResumeStore } from '@/src/store/resume-store';
import { useThemeColor } from '@/components/Themed';
import { useTranslation } from '@/src/i18n';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Video, ResizeMode } from 'expo-av';
import { cvApiService } from '@/src/services/cv-api';

const TOTAL_STEPS = 8; // 移除 Questions 步骤
const CURRENT_STEP = 7; // 从 step6 直接到这里

export default function Step8VerificationScreen() {
  const { resumeId, jobTitle: passedJobTitle } = useLocalSearchParams<{ resumeId: string; jobTitle?: string }>();
  const { currentResume, updateResume, resumes } = useResumeStore();
  const { t } = useTranslation();

  // Find the resume from store if currentResume is not available
  const resume = currentResume || resumes.find(r => r.id === resumeId);

  // 存储可编辑字段的状态
  const [editingField, setEditingField] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<string>('');

  // Personal Info 编辑状态
  const [personalInfo, setPersonalInfo] = useState({
    name: resume?.personalInfo?.name || '',
    email: resume?.personalInfo?.email || '',
    phone: resume?.personalInfo?.phone || '',
    location: resume?.personalInfo?.location || '',
  });

  // 申请职位（必填）
  const [positionApplied, setPositionApplied] = useState(
    passedJobTitle || resume?.positionApplied || resume?.extractedData?.desired_position || ''
  );

  // Bio 编辑状态
  const [bio, setBio] = useState(resume?.bio || resume?.summary || '');
  const [isGeneratingBio, setIsGeneratingBio] = useState(false);

  // Skills 编辑状态
  const [skills, setSkills] = useState<string[]>(resume?.skills || []);
  const [showAddSkillModal, setShowAddSkillModal] = useState(false);
  const [newSkill, setNewSkill] = useState('');

  // Experience 编辑状态
  const [experience, setExperience] = useState<Array<{
    title: string; company: string; startDate: string; endDate?: string; current?: boolean; description: string;
  }>>(resume?.experience || []);
  const [showExperienceModal, setShowExperienceModal] = useState(false);
  const [editingExperienceIndex, setEditingExperienceIndex] = useState<number | null>(null);
  const [experienceForm, setExperienceForm] = useState({ title: '', company: '', startDate: '', endDate: '', current: false, description: '' });

  // Education 编辑状态
  const [education, setEducation] = useState<Array<{
    school: string; degree: string; field: string; startDate: string; endDate?: string; current?: boolean;
  }>>(resume?.education || []);
  const [showEducationModal, setShowEducationModal] = useState(false);
  const [editingEducationIndex, setEditingEducationIndex] = useState<number | null>(null);
  const [educationForm, setEducationForm] = useState({ school: '', degree: '', field: '', startDate: '', endDate: '', current: false });

  // Languages 编辑状态
  const [languages, setLanguages] = useState<Array<{ language: string; proficiency: string }>>(resume?.languages || []);
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const [editingLanguageIndex, setEditingLanguageIndex] = useState<number | null>(null);
  const [languageForm, setLanguageForm] = useState({ language: '', proficiency: 'Intermediate' });

  // Video 编辑状态
  const [videoUri, setVideoUri] = useState(resume?.videoUri || '');
  const [showVideoModal, setShowVideoModal] = useState(false);
  const videoRef = useRef<Video>(null);

  // 验证错误
  const [errors, setErrors] = useState<Record<string, string>>({});

  // 初始化数据
  useEffect(() => {
    if (resume) {
      console.log('[Step8-Verification] Loading resume data:', {
        id: resume.id,
        positionApplied: resume.positionApplied,
        personalInfo: resume.personalInfo,
      });
      setPersonalInfo({
        name: resume.personalInfo?.name || '',
        email: resume.personalInfo?.email || '',
        phone: resume.personalInfo?.phone || '',
        location: resume.personalInfo?.location || '',
      });
      setPositionApplied(passedJobTitle || resume.positionApplied || resume.extractedData?.desired_position || '');
      setBio(resume.bio || resume.summary || '');
      setSkills(resume.skills || []);
      setExperience(resume.experience || []);
      setEducation(resume.education || []);
      setLanguages(resume.languages || []);
      setVideoUri(resume.videoUri || '');
    }
  }, [resume?.id, resume?.positionApplied, passedJobTitle]);

  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const primaryColor = useThemeColor({}, 'tint');
  const cardColor = useThemeColor({}, 'card');
  const borderColor = useThemeColor({}, 'border');
  const errorColor = '#EF4444';

  // 验证必填字段
  const validateFields = () => {
    const newErrors: Record<string, string> = {};
    if (!personalInfo.name.trim()) newErrors.name = 'Name is required';
    if (!personalInfo.email.trim()) newErrors.email = 'Email is required';
    if (!personalInfo.phone.trim()) newErrors.phone = 'Phone is required';
    if (!personalInfo.location.trim()) newErrors.location = 'Location is required';
    if (!positionApplied.trim()) newErrors.positionApplied = 'Position Applied is required';
    if (experience.length === 0) newErrors.experience = 'At least one experience is required';
    if (education.length === 0) newErrors.education = 'At least one education is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleContinue = () => {
    if (!validateFields()) {
      Alert.alert('Missing Required Fields', 'Please fill in all required fields marked with *');
      return;
    }
    if (resumeId && resume) {
      updateResume(resumeId, {
        currentStep: CURRENT_STEP + 1,
        title: positionApplied || 'My Resume', // 标题使用应聘职位名称
        personalInfo: personalInfo,
        positionApplied: positionApplied,
        bio: bio,
        skills: skills,
        experience: experience,
        education: education,
        languages: languages,
        videoUri: videoUri,
      });
    }
    router.push(`/(tabs)/post/candidate/step9-finish?resumeId=${resumeId}` as any);
  };

  const handleBack = () => {
    router.back();
  };

  // 开始编辑字段
  const startEditing = (fieldKey: string, currentValue: string) => {
    setEditingField(fieldKey);
    setEditValue(currentValue);
  };

  // 保存编辑的字段
  const saveField = (fieldKey: string) => {
    if (fieldKey.startsWith('personalInfo.')) {
      const key = fieldKey.replace('personalInfo.', '') as keyof typeof personalInfo;
      setPersonalInfo(prev => ({ ...prev, [key]: editValue }));
    } else if (fieldKey === 'bio') {
      setBio(editValue);
    }
    setEditingField(null);
    setEditValue('');
  };

  // 取消编辑
  const cancelEditing = () => {
    setEditingField(null);
    setEditValue('');
  };

  // 删除 skill
  const removeSkill = (index: number) => {
    setSkills(prev => prev.filter((_, i) => i !== index));
  };

  // 添加 skill
  const addSkill = () => {
    if (newSkill.trim()) {
      setSkills(prev => [...prev, newSkill.trim()]);
      setNewSkill('');
      setShowAddSkillModal(false);
    }
  };

  // AI 生成 Bio
  const handleGenerateBio = async () => {
    if (!resume) return;
    const cvResumeId = resume.extractedData?.filename || resume.fileName?.replace(/\.[^/.]+$/, '');
    if (!cvResumeId) {
      Alert.alert('Error', 'Resume ID not found. Please re-upload your CV.');
      return;
    }
    setIsGeneratingBio(true);
    try {
      const result = await cvApiService.generateBio(cvResumeId, 'professional');
      const generatedBio = result.bio?.en || result.bio?.zh || result.bio?.fr || '';
      if (generatedBio) {
        setBio(generatedBio);
        Alert.alert('Success', 'Bio generated successfully!');
      } else {
        Alert.alert('Info', 'No bio generated. Please write your bio manually.');
      }
    } catch (error) {
      console.error('Error generating bio:', error);
      Alert.alert('Error', 'Failed to generate bio. Please try again.');
    } finally {
      setIsGeneratingBio(false);
    }
  };

  // Experience 管理
  const openExperienceModal = (index?: number) => {
    if (index !== undefined) {
      setEditingExperienceIndex(index);
      const exp = experience[index];
      setExperienceForm({
        title: exp.title,
        company: exp.company,
        startDate: exp.startDate,
        endDate: exp.endDate || '',
        current: exp.current || false,
        description: exp.description,
      });
    } else {
      setEditingExperienceIndex(null);
      setExperienceForm({ title: '', company: '', startDate: '', endDate: '', current: false, description: '' });
    }
    setShowExperienceModal(true);
  };

  const saveExperience = () => {
    if (!experienceForm.title.trim() || !experienceForm.company.trim()) {
      Alert.alert('Error', 'Title and Company are required');
      return;
    }
    if (editingExperienceIndex !== null) {
      setExperience(prev => prev.map((e, i) => i === editingExperienceIndex ? experienceForm : e));
    } else {
      setExperience(prev => [...prev, experienceForm]);
    }
    setShowExperienceModal(false);
  };

  const removeExperience = (index: number) => {
    Alert.alert('Delete Experience', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => setExperience(prev => prev.filter((_, i) => i !== index)) },
    ]);
  };

  // Education 管理
  const openEducationModal = (index?: number) => {
    if (index !== undefined) {
      setEditingEducationIndex(index);
      const edu = education[index];
      setEducationForm({
        school: edu.school,
        degree: edu.degree,
        field: edu.field,
        startDate: edu.startDate,
        endDate: edu.endDate || '',
        current: edu.current || false,
      });
    } else {
      setEditingEducationIndex(null);
      setEducationForm({ school: '', degree: '', field: '', startDate: '', endDate: '', current: false });
    }
    setShowEducationModal(true);
  };

  const saveEducation = () => {
    if (!educationForm.school.trim() || !educationForm.degree.trim()) {
      Alert.alert('Error', 'School and Degree are required');
      return;
    }
    if (editingEducationIndex !== null) {
      setEducation(prev => prev.map((e, i) => i === editingEducationIndex ? educationForm : e));
    } else {
      setEducation(prev => [...prev, educationForm]);
    }
    setShowEducationModal(false);
  };

  const removeEducation = (index: number) => {
    Alert.alert('Delete Education', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => setEducation(prev => prev.filter((_, i) => i !== index)) },
    ]);
  };

  // Languages 管理
  const openLanguageModal = (index?: number) => {
    if (index !== undefined) {
      setEditingLanguageIndex(index);
      setLanguageForm(languages[index]);
    } else {
      setEditingLanguageIndex(null);
      setLanguageForm({ language: '', proficiency: 'Intermediate' });
    }
    setShowLanguageModal(true);
  };

  const saveLanguage = () => {
    if (!languageForm.language.trim()) {
      Alert.alert('Error', 'Language is required');
      return;
    }
    if (editingLanguageIndex !== null) {
      setLanguages(prev => prev.map((l, i) => i === editingLanguageIndex ? languageForm : l));
    } else {
      setLanguages(prev => [...prev, languageForm]);
    }
    setShowLanguageModal(false);
  };

  const removeLanguage = (index: number) => {
    Alert.alert('Delete Language', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => setLanguages(prev => prev.filter((_, i) => i !== index)) },
    ]);
  };

  // Video 选择
  const pickVideo = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Needed', 'Please grant permission to access your videos');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['videos'],
      allowsEditing: true,
      quality: 1,
      videoMaxDuration: 60,
    });
    if (!result.canceled && result.assets[0]) {
      setVideoUri(result.assets[0].uri);
      setShowVideoModal(false);
    }
  };

  const recordVideo = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Needed', 'Please grant permission to use the camera');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['videos'],
      allowsEditing: true,
      quality: 1,
      videoMaxDuration: 60,
    });
    if (!result.canceled && result.assets[0]) {
      setVideoUri(result.assets[0].uri);
      setShowVideoModal(false);
    }
  };

  // 渲染可编辑的普通字段
  const renderEditableSection = (
    title: string,
    fieldKey: string,
    content: string | undefined,
    icon: string
  ) => {
    const isEditing = editingField === fieldKey;
    const displayContent = content || '';

    return (
      <View style={[styles.section, { backgroundColor: cardColor, borderColor }]}>
        <View style={styles.sectionHeader}>
          <Ionicons name={icon as any} size={20} color={primaryColor} />
          <Text style={[styles.sectionTitle, { color: textColor }]}>{title}</Text>
          {!isEditing && (
            <TouchableOpacity
              style={styles.editIcon}
              onPress={() => startEditing(fieldKey, displayContent)}
            >
              <Ionicons name="pencil" size={16} color={primaryColor} />
            </TouchableOpacity>
          )}
        </View>
        {isEditing ? (
          <View style={styles.editContainer}>
            <TextInput
              style={[styles.editableInput, { color: textColor, borderColor }]}
              value={editValue}
              onChangeText={setEditValue}
              multiline={fieldKey === 'bio'}
              autoFocus
              placeholder="Enter value..."
              placeholderTextColor={textColor + '50'}
            />
            <View style={styles.editActions}>
              <TouchableOpacity
                style={[styles.editActionBtn, { backgroundColor: borderColor }]}
                onPress={cancelEditing}
              >
                <Text style={[styles.editActionText, { color: textColor }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.editActionBtn, { backgroundColor: primaryColor }]}
                onPress={() => saveField(fieldKey)}
              >
                <Text style={[styles.editActionText, { color: '#fff' }]}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity onPress={() => startEditing(fieldKey, displayContent)}>
            <Text style={[styles.sectionContent, { color: textColor, opacity: displayContent ? 1 : 0.5 }]}>
              {displayContent || 'Tap to add'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  // 渲染 Skills 区域（胶囊按钮样式）
  const renderSkillsSection = () => (
    <View style={[styles.section, { backgroundColor: cardColor, borderColor }]}>
      <View style={styles.sectionHeader}>
        <Ionicons name="construct-outline" size={20} color={primaryColor} />
        <Text style={[styles.sectionTitle, { color: textColor }]}>Skills</Text>
      </View>
      <View style={styles.skillsContainer}>
        {skills.map((skill, index) => (
          <View key={index} style={[styles.skillTag, { backgroundColor: primaryColor + '20', borderColor: primaryColor }]}>
            <Text style={[styles.skillTagText, { color: primaryColor }]}>{skill}</Text>
            <TouchableOpacity
              style={styles.skillRemoveBtn}
              onPress={() => removeSkill(index)}
            >
              <Ionicons name="close-circle" size={18} color={primaryColor} />
            </TouchableOpacity>
          </View>
        ))}
        <TouchableOpacity
          style={[styles.addSkillBtn, { borderColor: primaryColor }]}
          onPress={() => setShowAddSkillModal(true)}
        >
          <Ionicons name="add" size={20} color={primaryColor} />
        </TouchableOpacity>
      </View>
    </View>
  );

  // 渲染带必填标记的可编辑字段
  const renderRequiredEditableSection = (
    title: string,
    fieldKey: string,
    content: string | undefined,
    icon: string,
    required: boolean = false,
    errorKey?: string
  ) => {
    const isEditing = editingField === fieldKey;
    const displayContent = content || '';
    const hasError = errorKey && errors[errorKey];

    return (
      <View style={[styles.section, { backgroundColor: cardColor, borderColor: hasError ? errorColor : borderColor }]}>
        <View style={styles.sectionHeader}>
          <Ionicons name={icon as any} size={20} color={primaryColor} />
          <Text style={[styles.sectionTitle, { color: textColor }]}>
            {title}{required && <Text style={{ color: errorColor }}> *</Text>}
          </Text>
          {!isEditing && (
            <TouchableOpacity style={styles.editIcon} onPress={() => startEditing(fieldKey, displayContent)}>
              <Ionicons name="pencil" size={16} color={primaryColor} />
            </TouchableOpacity>
          )}
        </View>
        {isEditing ? (
          <View style={styles.editContainer}>
            <TextInput
              style={[styles.editableInput, { color: textColor, borderColor: hasError ? errorColor : borderColor }]}
              value={editValue}
              onChangeText={setEditValue}
              multiline={fieldKey === 'bio'}
              autoFocus
              placeholder="Enter value..."
              placeholderTextColor={textColor + '50'}
            />
            <View style={styles.editActions}>
              <TouchableOpacity style={[styles.editActionBtn, { backgroundColor: borderColor }]} onPress={cancelEditing}>
                <Text style={[styles.editActionText, { color: textColor }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.editActionBtn, { backgroundColor: primaryColor }]} onPress={() => saveField(fieldKey)}>
                <Text style={[styles.editActionText, { color: '#fff' }]}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity onPress={() => startEditing(fieldKey, displayContent)}>
            <Text style={[styles.sectionContent, { color: textColor, opacity: displayContent ? 1 : 0.5 }]}>
              {displayContent || 'Tap to add'}
            </Text>
          </TouchableOpacity>
        )}
        {hasError && <Text style={styles.errorText}>{errors[errorKey!]}</Text>}
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Progress */}
        <View style={styles.progressContainer}>
          <View style={[styles.progressBar, { backgroundColor: borderColor }]}>
            <View style={[styles.progressFill, { width: `${(CURRENT_STEP / TOTAL_STEPS) * 100}%`, backgroundColor: primaryColor }]} />
          </View>
          <Text style={[styles.progressText, { color: textColor }]}>Step {CURRENT_STEP} / {TOTAL_STEPS}</Text>
        </View>

        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: textColor }]}>{t('cvSteps.verification')}</Text>
          <Text style={[styles.subtitle, { color: textColor, opacity: 0.6 }]}>Review your profile before publishing</Text>
        </View>

        {/* 申请职位 - 必填 */}
        <View style={[styles.section, { backgroundColor: cardColor, borderColor: errors.positionApplied ? errorColor : borderColor }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="briefcase-outline" size={20} color={primaryColor} />
            <Text style={[styles.sectionTitle, { color: textColor }]}>Position Applied<Text style={{ color: errorColor }}> *</Text></Text>
          </View>
          <TextInput
            style={[styles.editableInput, { color: textColor, borderColor: errors.positionApplied ? errorColor : borderColor }]}
            value={positionApplied}
            onChangeText={setPositionApplied}
            placeholder="Enter position you are applying for..."
            placeholderTextColor={textColor + '50'}
          />
          {errors.positionApplied && <Text style={styles.errorText}>{errors.positionApplied}</Text>}
        </View>

        {/* Personal Info - 必填 */}
        {renderRequiredEditableSection('Name', 'personalInfo.name', personalInfo.name, 'person-outline', true, 'name')}
        {renderRequiredEditableSection('Email', 'personalInfo.email', personalInfo.email, 'mail-outline', true, 'email')}
        {renderRequiredEditableSection('Phone', 'personalInfo.phone', personalInfo.phone, 'call-outline', true, 'phone')}
        {renderRequiredEditableSection('Location', 'personalInfo.location', personalInfo.location, 'location-outline', true, 'location')}

        {/* Skills */}
        {renderSkillsSection()}

        {/* Bio - 带 AI 按钮 */}
        <View style={[styles.section, { backgroundColor: cardColor, borderColor }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="document-text-outline" size={20} color={primaryColor} />
            <Text style={[styles.sectionTitle, { color: textColor }]}>Bio</Text>
            <TouchableOpacity style={[styles.aiButton, { backgroundColor: primaryColor + '20' }]} onPress={handleGenerateBio} disabled={isGeneratingBio}>
              {isGeneratingBio ? (
                <ActivityIndicator size="small" color={primaryColor} />
              ) : (
                <>
                  <Ionicons name="sparkles" size={14} color={primaryColor} />
                  <Text style={[styles.aiButtonText, { color: primaryColor }]}>AI</Text>
                </>
              )}
            </TouchableOpacity>
            <TouchableOpacity style={styles.editIcon} onPress={() => startEditing('bio', bio)}>
              <Ionicons name="pencil" size={16} color={primaryColor} />
            </TouchableOpacity>
          </View>
          {editingField === 'bio' ? (
            <View style={styles.editContainer}>
              <TextInput
                style={[styles.editableInput, { color: textColor, borderColor, minHeight: 100 }]}
                value={editValue}
                onChangeText={setEditValue}
                multiline
                autoFocus
                placeholder="Enter your bio..."
                placeholderTextColor={textColor + '50'}
              />
              <View style={styles.editActions}>
                <TouchableOpacity style={[styles.editActionBtn, { backgroundColor: borderColor }]} onPress={cancelEditing}>
                  <Text style={[styles.editActionText, { color: textColor }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.editActionBtn, { backgroundColor: primaryColor }]} onPress={() => saveField('bio')}>
                  <Text style={[styles.editActionText, { color: '#fff' }]}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <TouchableOpacity onPress={() => startEditing('bio', bio)}>
              <Text style={[styles.sectionContent, { color: textColor, opacity: bio ? 1 : 0.5 }]}>{bio || 'Tap to add'}</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Experience - 必填，可编辑 */}
        <View style={[styles.section, { backgroundColor: cardColor, borderColor: errors.experience ? errorColor : borderColor }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="briefcase-outline" size={20} color={primaryColor} />
            <Text style={[styles.sectionTitle, { color: textColor }]}>Experience<Text style={{ color: errorColor }}> *</Text></Text>
            <TouchableOpacity style={styles.editIcon} onPress={() => openExperienceModal()}>
              <Ionicons name="add-circle-outline" size={20} color={primaryColor} />
            </TouchableOpacity>
          </View>
          {experience.length > 0 ? (
            experience.map((exp, i) => (
              <View key={i} style={styles.listItemEditable}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.listItemTitle, { color: textColor }]}>{exp.title}</Text>
                  <Text style={[styles.listItemSubtitle, { color: textColor, opacity: 0.7 }]}>
                    {exp.company} • {exp.startDate} - {exp.current ? 'Present' : exp.endDate}
                  </Text>
                </View>
                <TouchableOpacity style={styles.itemEditBtn} onPress={() => openExperienceModal(i)}>
                  <Ionicons name="pencil" size={16} color={primaryColor} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.itemDeleteBtn} onPress={() => removeExperience(i)}>
                  <Ionicons name="trash-outline" size={16} color={errorColor} />
                </TouchableOpacity>
              </View>
            ))
          ) : (
            <Text style={[styles.sectionContent, { color: textColor, opacity: 0.5 }]}>Tap + to add experience</Text>
          )}
          {errors.experience && <Text style={styles.errorText}>{errors.experience}</Text>}
        </View>

        {/* Education - 必填，可编辑 */}
        <View style={[styles.section, { backgroundColor: cardColor, borderColor: errors.education ? errorColor : borderColor }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="school-outline" size={20} color={primaryColor} />
            <Text style={[styles.sectionTitle, { color: textColor }]}>Education<Text style={{ color: errorColor }}> *</Text></Text>
            <TouchableOpacity style={styles.editIcon} onPress={() => openEducationModal()}>
              <Ionicons name="add-circle-outline" size={20} color={primaryColor} />
            </TouchableOpacity>
          </View>
          {education.length > 0 ? (
            education.map((edu, i) => (
              <View key={i} style={styles.listItemEditable}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.listItemTitle, { color: textColor }]}>{edu.degree} in {edu.field}</Text>
                  <Text style={[styles.listItemSubtitle, { color: textColor, opacity: 0.7 }]}>
                    {edu.school} • {edu.startDate} - {edu.current ? 'Present' : edu.endDate}
                  </Text>
                </View>
                <TouchableOpacity style={styles.itemEditBtn} onPress={() => openEducationModal(i)}>
                  <Ionicons name="pencil" size={16} color={primaryColor} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.itemDeleteBtn} onPress={() => removeEducation(i)}>
                  <Ionicons name="trash-outline" size={16} color={errorColor} />
                </TouchableOpacity>
              </View>
            ))
          ) : (
            <Text style={[styles.sectionContent, { color: textColor, opacity: 0.5 }]}>Tap + to add education</Text>
          )}
          {errors.education && <Text style={styles.errorText}>{errors.education}</Text>}
        </View>

        {/* Languages - 可编辑 */}
        <View style={[styles.section, { backgroundColor: cardColor, borderColor }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="language-outline" size={20} color={primaryColor} />
            <Text style={[styles.sectionTitle, { color: textColor }]}>Languages</Text>
            <TouchableOpacity style={styles.editIcon} onPress={() => openLanguageModal()}>
              <Ionicons name="add-circle-outline" size={20} color={primaryColor} />
            </TouchableOpacity>
          </View>
          {languages.length > 0 ? (
            languages.map((lang, i) => (
              <View key={i} style={styles.listItemEditable}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.listItemTitle, { color: textColor }]}>{lang.language}</Text>
                  <Text style={[styles.listItemSubtitle, { color: textColor, opacity: 0.7 }]}>{lang.proficiency}</Text>
                </View>
                <TouchableOpacity style={styles.itemEditBtn} onPress={() => openLanguageModal(i)}>
                  <Ionicons name="pencil" size={16} color={primaryColor} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.itemDeleteBtn} onPress={() => removeLanguage(i)}>
                  <Ionicons name="trash-outline" size={16} color={errorColor} />
                </TouchableOpacity>
              </View>
            ))
          ) : (
            <Text style={[styles.sectionContent, { color: textColor, opacity: 0.5 }]}>Tap + to add language</Text>
          )}
        </View>

        {/* Video - 可上传 */}
        <TouchableOpacity style={[styles.section, { backgroundColor: cardColor, borderColor }]} onPress={() => setShowVideoModal(true)}>
          <View style={styles.sectionHeader}>
            <Ionicons name="videocam-outline" size={20} color={primaryColor} />
            <Text style={[styles.sectionTitle, { color: textColor }]}>Video</Text>
            <Ionicons name="chevron-forward" size={20} color={textColor + '50'} />
          </View>
          {videoUri ? (
            <View style={styles.videoPreview}>
              <Video
                ref={videoRef}
                source={{ uri: videoUri }}
                style={styles.videoThumbnail}
                resizeMode={ResizeMode.COVER}
                shouldPlay={false}
              />
              <Text style={[styles.sectionContent, { color: primaryColor }]}>Video uploaded ✓</Text>
            </View>
          ) : (
            <Text style={[styles.sectionContent, { color: textColor, opacity: 0.5 }]}>Tap to upload or record video</Text>
          )}
        </TouchableOpacity>

        {/* Certifications */}
        {resume?.certifications && resume.certifications.length > 0 && (
          <View style={[styles.section, { backgroundColor: cardColor, borderColor }]}>
            <View style={styles.sectionHeader}>
              <Ionicons name="ribbon-outline" size={20} color={primaryColor} />
              <Text style={[styles.sectionTitle, { color: textColor }]}>Certifications</Text>
            </View>
            {resume.certifications.map((cert, i) => (
              <View key={i} style={styles.listItem}>
                <Text style={[styles.listItemTitle, { color: textColor }]}>{cert.name}</Text>
                <Text style={[styles.listItemSubtitle, { color: textColor, opacity: 0.7 }]}>{cert.issuer} • {cert.date}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Bottom Buttons */}
      <View style={[styles.bottomBar, { backgroundColor: cardColor, borderTopColor: borderColor }]}>
        <TouchableOpacity style={[styles.backButton, { borderColor }]} onPress={handleBack}>
          <Text style={[styles.backButtonText, { color: textColor }]}>{t('cvSteps.back')}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.continueButton, { backgroundColor: primaryColor }]} onPress={handleContinue}>
          <Text style={styles.continueButtonText}>{t('cvSteps.continue')}</Text>
        </TouchableOpacity>
      </View>

      {/* Add Skill Modal */}
      <Modal visible={showAddSkillModal} transparent animationType="fade" onRequestClose={() => setShowAddSkillModal(false)}>
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={[styles.modalContent, { backgroundColor: cardColor }]}>
            <Text style={[styles.modalTitle, { color: textColor }]}>Add Skill</Text>
            <TextInput style={[styles.modalInput, { color: textColor, borderColor }]} value={newSkill} onChangeText={setNewSkill} placeholder="Enter skill name..." placeholderTextColor={textColor + '50'} autoFocus />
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

      {/* Experience Modal */}
      <Modal visible={showExperienceModal} transparent animationType="slide" onRequestClose={() => setShowExperienceModal(false)}>
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView style={{ width: '100%', maxWidth: 400 }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}>
            <View style={[styles.modalContent, { backgroundColor: cardColor }]}>
              <Text style={[styles.modalTitle, { color: textColor }]}>{editingExperienceIndex !== null ? 'Edit' : 'Add'} Experience</Text>
              <TextInput style={[styles.modalInput, { color: textColor, borderColor }]} value={experienceForm.title} onChangeText={v => setExperienceForm(p => ({ ...p, title: v }))} placeholder="Job Title *" placeholderTextColor={textColor + '50'} />
              <TextInput style={[styles.modalInput, { color: textColor, borderColor }]} value={experienceForm.company} onChangeText={v => setExperienceForm(p => ({ ...p, company: v }))} placeholder="Company *" placeholderTextColor={textColor + '50'} />
              <TextInput style={[styles.modalInput, { color: textColor, borderColor }]} value={experienceForm.startDate} onChangeText={v => setExperienceForm(p => ({ ...p, startDate: v }))} placeholder="Start Date (e.g., Jan 2020)" placeholderTextColor={textColor + '50'} />
              <TextInput style={[styles.modalInput, { color: textColor, borderColor }]} value={experienceForm.endDate} onChangeText={v => setExperienceForm(p => ({ ...p, endDate: v }))} placeholder="End Date (or leave empty if current)" placeholderTextColor={textColor + '50'} />
              <TextInput style={[styles.modalInput, { color: textColor, borderColor, minHeight: 80 }]} value={experienceForm.description} onChangeText={v => setExperienceForm(p => ({ ...p, description: v }))} placeholder="Description" placeholderTextColor={textColor + '50'} multiline />
              <View style={styles.modalActions}>
                <TouchableOpacity style={[styles.modalBtn, { backgroundColor: borderColor }]} onPress={() => setShowExperienceModal(false)}>
                  <Text style={[styles.modalBtnText, { color: textColor }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.modalBtn, { backgroundColor: primaryColor }]} onPress={saveExperience}>
                  <Text style={[styles.modalBtnText, { color: '#fff' }]}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      {/* Education Modal */}
      <Modal visible={showEducationModal} transparent animationType="slide" onRequestClose={() => setShowEducationModal(false)}>
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView style={{ width: '100%', maxWidth: 400 }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}>
            <View style={[styles.modalContent, { backgroundColor: cardColor }]}>
              <Text style={[styles.modalTitle, { color: textColor }]}>{editingEducationIndex !== null ? 'Edit' : 'Add'} Education</Text>
              <TextInput style={[styles.modalInput, { color: textColor, borderColor }]} value={educationForm.school} onChangeText={v => setEducationForm(p => ({ ...p, school: v }))} placeholder="School/University *" placeholderTextColor={textColor + '50'} />
              <TextInput style={[styles.modalInput, { color: textColor, borderColor }]} value={educationForm.degree} onChangeText={v => setEducationForm(p => ({ ...p, degree: v }))} placeholder="Degree *" placeholderTextColor={textColor + '50'} />
              <TextInput style={[styles.modalInput, { color: textColor, borderColor }]} value={educationForm.field} onChangeText={v => setEducationForm(p => ({ ...p, field: v }))} placeholder="Field of Study" placeholderTextColor={textColor + '50'} />
              <TextInput style={[styles.modalInput, { color: textColor, borderColor }]} value={educationForm.startDate} onChangeText={v => setEducationForm(p => ({ ...p, startDate: v }))} placeholder="Start Date" placeholderTextColor={textColor + '50'} />
              <TextInput style={[styles.modalInput, { color: textColor, borderColor }]} value={educationForm.endDate} onChangeText={v => setEducationForm(p => ({ ...p, endDate: v }))} placeholder="End Date" placeholderTextColor={textColor + '50'} />
              <View style={styles.modalActions}>
                <TouchableOpacity style={[styles.modalBtn, { backgroundColor: borderColor }]} onPress={() => setShowEducationModal(false)}>
                  <Text style={[styles.modalBtnText, { color: textColor }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.modalBtn, { backgroundColor: primaryColor }]} onPress={saveEducation}>
                  <Text style={[styles.modalBtnText, { color: '#fff' }]}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      {/* Language Modal */}
      <Modal visible={showLanguageModal} transparent animationType="slide" onRequestClose={() => setShowLanguageModal(false)}>
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={[styles.modalContent, { backgroundColor: cardColor }]}>
            <Text style={[styles.modalTitle, { color: textColor }]}>{editingLanguageIndex !== null ? 'Edit' : 'Add'} Language</Text>
            <TextInput style={[styles.modalInput, { color: textColor, borderColor }]} value={languageForm.language} onChangeText={v => setLanguageForm(p => ({ ...p, language: v }))} placeholder="Language *" placeholderTextColor={textColor + '50'} />
            <TextInput style={[styles.modalInput, { color: textColor, borderColor }]} value={languageForm.proficiency} onChangeText={v => setLanguageForm(p => ({ ...p, proficiency: v }))} placeholder="Proficiency (e.g., Native, Fluent)" placeholderTextColor={textColor + '50'} />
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
  scrollContent: { padding: 20 },
  progressContainer: { marginBottom: 24 },
  progressBar: { height: 4, borderRadius: 2, marginBottom: 8 },
  progressFill: { height: '100%', borderRadius: 2 },
  progressText: { fontSize: 12, textAlign: 'center' },
  header: { marginBottom: 24 },
  title: { fontSize: 28, fontWeight: 'bold', marginBottom: 8 },
  subtitle: { fontSize: 16 },
  section: { borderRadius: 12, borderWidth: 1, padding: 16, marginBottom: 12 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 8, flex: 1 },
  sectionTitle: { fontSize: 16, fontWeight: '600', flex: 1 },
  sectionContent: { fontSize: 14, lineHeight: 20 },
  listItem: { marginBottom: 12 },
  listItemTitle: { fontSize: 14, fontWeight: '500' },
  listItemSubtitle: { fontSize: 12 },
  listItemDescription: { fontSize: 12, marginTop: 4 },
  sectionDivider: {
    marginTop: 16,
    marginBottom: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5'
  },
  dividerText: { fontSize: 14, fontWeight: '600' },
  editableInput: {
    fontSize: 14,
    lineHeight: 20,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    minHeight: 44,
    textAlignVertical: 'top',
  },
  editIcon: {
    padding: 4,
  },
  editContainer: {
    gap: 8,
  },
  editActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  editActionBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  editActionText: {
    fontSize: 14,
    fontWeight: '500',
  },
  // Skills 胶囊按钮样式
  skillsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  skillTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 12,
    paddingRight: 4,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    gap: 4,
  },
  skillTagText: {
    fontSize: 14,
    fontWeight: '500',
  },
  skillRemoveBtn: {
    padding: 2,
  },
  addSkillBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Modal 样式
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 16,
    padding: 20,
    gap: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
  modalInput: {
    fontSize: 16,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  modalBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  modalBtnText: {
    fontSize: 16,
    fontWeight: '500',
  },
  bottomBar: { flexDirection: 'row', padding: 16, gap: 12, borderTopWidth: 1 },
  backButton: { flex: 1, borderWidth: 1, borderRadius: 8, padding: 16, alignItems: 'center' },
  backButtonText: { fontSize: 16, fontWeight: '600' },
  continueButton: { flex: 2, borderRadius: 8, padding: 16, alignItems: 'center' },
  continueButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  // 错误提示
  errorText: { color: '#EF4444', fontSize: 12, marginTop: 4 },
  // AI 按钮
  aiButton: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, gap: 4 },
  aiButtonText: { fontSize: 12, fontWeight: '600' },
  // 可编辑列表项
  listItemEditable: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#E5E5E5' },
  itemEditBtn: { padding: 8 },
  itemDeleteBtn: { padding: 8 },
  // Video
  videoPreview: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  videoThumbnail: { width: 60, height: 60, borderRadius: 8 },
  videoOptionBtn: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 12, gap: 12, marginBottom: 8 },
  videoOptionText: { fontSize: 16 },
});

