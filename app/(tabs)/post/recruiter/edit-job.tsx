import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Dimensions,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Video, ResizeMode } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColor } from '@/components/Themed';
import { useThemeStore } from '@/src/store/theme-store';
import { useAuthStore } from '@/src/store/auth-store';
import { useCompanyProfileStore } from '@/src/store/company-profile-store';
import { getJobById, updateJob } from '@/src/services/api';
import { useTranslation } from '@/src/i18n';

const { width } = Dimensions.get('window');

export default function EditJobScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ jobId: string }>();
  const { jobId } = params;
  const { t } = useTranslation();
  const { isDark } = useThemeStore();
  const { user, sessionToken } = useAuthStore();
  const { profile: companyProfile, loadProfile } = useCompanyProfileStore();
  
  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'mutedText');
  const cardColor = useThemeColor({}, 'card');
  const primaryColor = useThemeColor({}, 'primary');
  const borderColor = isDark ? '#333' : '#E5E5E5';
  
  const videoRef = useRef<Video>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  
  // Form state
  const [jobData, setJobData] = useState<any>(null);
  const [formData, setFormData] = useState({
    title: '',
    location: '',
    jobType: '',
    contractType: '',
    workLocationType: '',
    description: '',
    requirements: [] as string[],
    skills: [] as string[],
    benefits: [] as string[],
    salaryMin: '',
    salaryMax: '',
    salaryPeriod: '',
    salaryCurrency: 'CAD',
    questions: [] as any[],
  });
  
  // Load company profile on mount
  useEffect(() => {
    if (sessionToken) {
      loadProfile(sessionToken);
    }
  }, [sessionToken, loadProfile]);
  
  // Load job data on mount
  useEffect(() => {
    loadJobData();
  }, [jobId]);
  
  const loadJobData = async () => {
    if (!jobId) {
      Alert.alert('Error', 'Job ID is required');
      router.back();
      return;
    }
    
    setIsLoading(true);
    try {
      console.log('📥 [EDIT-JOB] Loading job data:', jobId);
      const job = await getJobById(jobId);
      
      if (!job) {
        Alert.alert('Error', 'Job not found');
        router.back();
        return;
      }
      
      console.log('✅ [EDIT-JOB] Job data loaded:', job.title);
      setJobData(job);
      setFormData({
        title: job.title || '',
        location: job.location || '',
        jobType: job.jobType || '',
        contractType: job.contractType || '',
        workLocationType: job.workLocationType || '',
        description: job.description || '',
        requirements: job.requirements || [],
        skills: job.skills || [],
        benefits: job.benefits || [],
        salaryMin: job.salaryMin?.toString() || '',
        salaryMax: job.salaryMax?.toString() || '',
        salaryPeriod: job.salaryPeriod || 'Year',
        salaryCurrency: job.salaryCurrency || 'CAD',
        questions: job.questions || [],
      });
    } catch (error) {
      console.error('❌ [EDIT-JOB] Failed to load job:', error);
      Alert.alert('Error', 'Failed to load job data');
      router.back();
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleVideoPress = async () => {
    if (!videoRef.current) return;
    try {
      if (isPlaying) {
        await videoRef.current.pauseAsync();
        setIsPlaying(false);
      } else {
        await videoRef.current.playAsync();
        setIsPlaying(true);
      }
    } catch (error) {
      console.error('Error toggling video playback:', error);
    }
  };
  
  const handleSave = async () => {
    if (!jobId || !companyProfile?.id || !sessionToken) {
      Alert.alert('Error', 'Missing required data to save');
      return;
    }
    
    setIsSaving(true);
    try {
      console.log('💾 [EDIT-JOB] Saving job changes...');
      const updateData = {
        title: formData.title,
        location: formData.location,
        jobType: formData.jobType,
        contractType: formData.contractType,
        workLocationType: formData.workLocationType,
        description: formData.description,
        requirements: formData.requirements,
        skills: formData.skills,
        benefits: formData.benefits,
        salaryMin: formData.salaryMin ? parseInt(formData.salaryMin) : undefined,
        salaryMax: formData.salaryMax ? parseInt(formData.salaryMax) : undefined,
        salaryPeriod: formData.salaryPeriod,
        salaryCurrency: formData.salaryCurrency,
        questions: formData.questions,
      };
      
      await updateJob(companyProfile.id, jobId, updateData, sessionToken);
      console.log('✅ [EDIT-JOB] Job saved successfully');
      Alert.alert('Success', 'Job offer updated successfully', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (error) {
      console.error('❌ [EDIT-JOB] Failed to save job:', error);
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to save job');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    router.back();
  };

  const updateField = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor }]} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={primaryColor} />
          <Text style={[styles.loadingText, { color: textColor }]}>Loading job data...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const videoUrl = jobData?.videoUrl;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]} edges={['top']}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: borderColor }]}>
        <TouchableOpacity style={styles.cancelButton} onPress={handleCancel}>
          <Text style={[styles.cancelButtonText, { color: mutedColor }]}>{t('common.cancel')}</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: textColor }]}>{t('job.editJobOffer')}</Text>
        <TouchableOpacity
          style={[styles.saveButton, { backgroundColor: primaryColor }]}
          onPress={handleSave}
          disabled={isSaving}
        >
          {isSaving ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.saveButtonText}>{t('common.save')}</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Video Preview */}
        {videoUrl && (
          <View style={styles.videoSection}>
            <Text style={[styles.sectionTitle, { color: textColor }]}>Video</Text>
            <TouchableOpacity style={styles.videoContainer} onPress={handleVideoPress} activeOpacity={0.9}>
              <Video
                ref={videoRef}
                source={{ uri: videoUrl }}
                style={styles.video}
                resizeMode={ResizeMode.COVER}
                isLooping={false}
                shouldPlay={false}
              />
              {!isPlaying && (
                <View style={styles.playButton}>
                  <Ionicons name="play" size={40} color="#FFFFFF" />
                </View>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Job Title */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: textColor }]}>{t('job.title')}</Text>
          <TextInput
            style={[styles.input, { backgroundColor: cardColor, color: textColor, borderColor }]}
            value={formData.title}
            onChangeText={(text) => updateField('title', text)}
            placeholder="e.g. Senior Software Engineer"
            placeholderTextColor={mutedColor}
          />
        </View>

        {/* Location */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: textColor }]}>{t('job.location')}</Text>
          <TextInput
            style={[styles.input, { backgroundColor: cardColor, color: textColor, borderColor }]}
            value={formData.location}
            onChangeText={(text) => updateField('location', text)}
            placeholder="e.g. Montreal, QC"
            placeholderTextColor={mutedColor}
          />
        </View>

        {/* Job Type */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: textColor }]}>{t('job.jobType')}</Text>
          <View style={styles.chipContainer}>
            {['Full-time', 'Part-time', 'Contract', 'Internship'].map((type) => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.chip,
                  { borderColor },
                  formData.jobType === type && { backgroundColor: primaryColor, borderColor: primaryColor },
                ]}
                onPress={() => updateField('jobType', type)}
              >
                <Text style={[styles.chipText, formData.jobType === type && { color: '#FFFFFF' }]}>{type}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Work Location Type */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: textColor }]}>{t('job.workLocationType')}</Text>
          <View style={styles.chipContainer}>
            {['Onsite', 'Remote', 'Hybrid'].map((type) => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.chip,
                  { borderColor },
                  formData.workLocationType === type && { backgroundColor: primaryColor, borderColor: primaryColor },
                ]}
                onPress={() => updateField('workLocationType', type)}
              >
                <Text style={[styles.chipText, formData.workLocationType === type && { color: '#FFFFFF' }]}>{type}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Description */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: textColor }]}>{t('job.description')}</Text>
          <TextInput
            style={[styles.textArea, { backgroundColor: cardColor, color: textColor, borderColor }]}
            value={formData.description}
            onChangeText={(text) => updateField('description', text)}
            placeholder="Describe the job role..."
            placeholderTextColor={mutedColor}
            multiline
            numberOfLines={5}
            textAlignVertical="top"
          />
        </View>

        {/* Salary */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: textColor }]}>{t('job.salary')}</Text>
          <View style={styles.salaryRow}>
            <TextInput
              style={[styles.salaryInput, { backgroundColor: cardColor, color: textColor, borderColor }]}
              value={formData.salaryMin}
              onChangeText={(text) => updateField('salaryMin', text)}
              placeholder="Min"
              placeholderTextColor={mutedColor}
              keyboardType="numeric"
            />
            <Text style={[styles.salaryDash, { color: mutedColor }]}>-</Text>
            <TextInput
              style={[styles.salaryInput, { backgroundColor: cardColor, color: textColor, borderColor }]}
              value={formData.salaryMax}
              onChangeText={(text) => updateField('salaryMax', text)}
              placeholder="Max"
              placeholderTextColor={mutedColor}
              keyboardType="numeric"
            />
          </View>
          <View style={styles.chipContainer}>
            {['Hour', 'Week', 'Month', 'Year'].map((period) => (
              <TouchableOpacity
                key={period}
                style={[
                  styles.chip,
                  { borderColor },
                  formData.salaryPeriod === period && { backgroundColor: primaryColor, borderColor: primaryColor },
                ]}
                onPress={() => updateField('salaryPeriod', period)}
              >
                <Text style={[styles.chipText, formData.salaryPeriod === period && { color: '#FFFFFF' }]}>
                  {t(`salary.per${period}` as any)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  cancelButton: {
    padding: 8,
  },
  cancelButtonText: {
    fontSize: 16,
  },
  saveButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  videoSection: {
    marginBottom: 24,
  },
  videoContainer: {
    width: '100%',
    aspectRatio: 9 / 16,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#000',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  playButton: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: -30,
    marginTop: -30,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    minHeight: 120,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 14,
  },
  salaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  salaryInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  salaryDash: {
    fontSize: 18,
  },
});

