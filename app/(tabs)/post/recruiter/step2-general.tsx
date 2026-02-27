import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useThemeColor } from '@/components/Themed';
import { usePostStore } from '@/src/store/post-store';
import { useCompanyProfileStore } from '@/src/store/company-profile-store';
import { useAuthStore } from '@/src/store/auth-store';
// 🔥 DISABLED: Backend API imports - now using frontend direct transcription
// import { getTranscript, getVideoProcessingStatus, VideoProcessingStatus } from '@/src/services/jd-generator-api';
import NetInfo from '@react-native-community/netinfo';
import { EnhancedTranscription } from '@/components/EnhancedTranscription';
import { RadioButtonGroup } from '@/components/RadioButtonGroup';
import { AssemblyAITranscript } from '@/src/services/assemblyai';
import { ExtractedJobInfo } from '@/src/services/groq-ai';
import { ExtractedTags } from '@/src/services/jd-generator-api';

export default function Step2GeneralScreen() {
  const router = useRouter();
  const backgroundColor = useThemeColor({}, 'background');
  const { recruiterFormData, updateRecruiterFormData } = usePostStore();
  const { profile: companyProfile, loadProfile } = useCompanyProfileStore();
  const { sessionToken } = useAuthStore();

  const [jobTitle, setJobTitle] = useState(recruiterFormData.jobTitle || '');
  const [companyName, setCompanyName] = useState(
    recruiterFormData.companyName || companyProfile?.companyName || ''
  );
  const [location, setLocation] = useState(recruiterFormData.location || '');
  const [jobType, setJobType] = useState(recruiterFormData.jobType || 'Full-time');
  const [contractType, setContractType] = useState(recruiterFormData.contractType || 'Permanent');
  const [workLocationType, setWorkLocationType] = useState(recruiterFormData.workLocationType || 'On-site');
  const [processingStatus, setProcessingStatus] = useState<string>('');
  const [processingError, setProcessingError] = useState<string>('');

  // Network retry state
  const [isOnline, setIsOnline] = useState(true);
  const [networkRetryCount, setNetworkRetryCount] = useState(0);
  const [showRetryButton, setShowRetryButton] = useState(false);

  // Load company profile and auto-fill company name
  useEffect(() => {
    if (sessionToken) {
      console.log('📥 [STEP2] Loading company profile with token...');
      loadProfile(sessionToken);
    }
  }, [sessionToken]);

  // Auto-fill company name from company profile
  useEffect(() => {
    if (companyProfile?.companyName && !recruiterFormData.companyName) {
      setCompanyName(companyProfile.companyName);
    }
  }, [companyProfile]);

  // Monitor network connectivity
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      const online = state.isConnected ?? true;
      setIsOnline(online);

      if (online) {
        console.log('🌐 [NETWORK] Connection restored');
        if (showRetryButton) {
          console.log('🔄 [NETWORK] Auto-resuming polling after network restoration');
          setShowRetryButton(false);
          setNetworkRetryCount(0);
        }
      } else {
        console.warn('⚠️ [NETWORK] Connection lost');
      }
    });

    return () => unsubscribe();
  }, [showRetryButton]);

  // Exponential backoff for network retries
  const getRetryDelay = (retryCount: number): number => {
    // Exponential backoff: 1s, 2s, 4s, 8s, 16s, max 30s
    const baseDelay = 1000;
    const maxDelay = 30000;
    const delay = Math.min(baseDelay * Math.pow(2, retryCount), maxDelay);
    return delay;
  };

  // Fetch with retry logic
  const fetchWithRetry = async <T,>(
    fetchFn: () => Promise<T>,
    maxRetries: number = 3,
    context: string = 'API call'
  ): Promise<T> => {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        // Check network connectivity before attempting
        const netState = await NetInfo.fetch();
        if (!netState.isConnected) {
          throw new Error('No network connection');
        }

        const result = await fetchFn();

        // Reset retry count on success
        if (attempt > 0) {
          console.log(`✅ [RETRY] ${context} succeeded after ${attempt} retries`);
          setNetworkRetryCount(0);
        }

        return result;
      } catch (error: any) {
        lastError = error;
        const isNetworkError =
          error?.message?.includes('Network request failed') ||
          error?.message?.includes('No network connection') ||
          error?.message?.includes('timeout') ||
          error?.code === 'ECONNABORTED';

        if (isNetworkError && attempt < maxRetries) {
          const delay = getRetryDelay(attempt);
          console.warn(`⚠️ [RETRY] ${context} failed (attempt ${attempt + 1}/${maxRetries + 1}), retrying in ${delay}ms...`);
          console.warn(`⚠️ [RETRY] Error: ${error?.message || String(error)}`);

          setNetworkRetryCount(attempt + 1);
          setProcessingStatus(`Network issue detected. Retrying (${attempt + 1}/${maxRetries})...`);

          await new Promise(resolve => setTimeout(resolve, delay));
        } else {
          // Non-network error or max retries reached
          break;
        }
      }
    }

    // All retries failed
    console.error(`❌ [RETRY] ${context} failed after ${maxRetries + 1} attempts`);
    throw lastError || new Error(`${context} failed`);
  };

  // Manual retry function
  const handleManualRetry = () => {
    console.log('🔄 [MANUAL] User triggered manual retry');
    setShowRetryButton(false);
    setNetworkRetryCount(0);
    setProcessingError('');
    setProcessingStatus('Retrying...');

    // Restart polling
    startPolling();
  };

  // 🔥 DISABLED: Backend API polling - now using frontend direct transcription
  // Start polling function (extracted for reusability)
  const startPolling = () => {
    // ⚠️ BACKEND API DISABLED - Using frontend direct transcription instead
    console.log('⚠️ [STEP2] Backend polling disabled - use Direct Transcription button instead');
    return; // Early return to disable backend polling

    /* DISABLED CODE - Backend API Polling
    const videoId = recruiterFormData.videoId;
    if (!videoId) return;

    console.log(`🔄 [STEP2] Starting video processing status polling for videoId: ${videoId}`);
    setProcessingStatus('Checking video processing status...');

    let pollCount = 0;
    const maxPolls = 60; // Poll for up to 5 minutes (60 * 5 seconds)

    const pollInterval = setInterval(async () => {
      pollCount++;
      console.log(`🔄 [STEP2] Polling attempt ${pollCount}/${maxPolls}`);

      try {
        // Get five-step processing status with retry logic
        const status = await fetchWithRetry(
          () => getVideoProcessingStatus(videoId),
          3, // Max 3 retries per poll
          `Status check (poll ${pollCount})`
        );

        console.log('📊 [STEP2] Processing status:');
        console.log(`  - Upload: ${status.upload.completed ? '✅' : '⏳'} ${status.upload.status}`);
        console.log(`  - Ready: ${status.ready.completed ? '✅' : '⏳'} ${status.ready.status}`);
        console.log(`  - Transfer: ${status.transfer.completed ? '✅' : '⏳'} ${status.transfer.status}`);
        console.log(`  - Transcribe: ${status.transcribe.completed ? '✅' : '⏳'} ${status.transcribe.status}`);
        console.log(`  - Extract: ${status.extract.completed ? '✅' : '⏳'} ${status.extract.status}`);
        console.log(`  - Overall: ${status.overall.phase} (${status.overall.progress}%)`);

        // Update UI with current phase
        const phaseEmoji = {
          upload: '📤',
          ready: '🎬',
          transfer: '💾',
          transcribe: '🎙️',
          extract: '📝'
        };

        const currentPhase = status.overall.phase.toLowerCase();
        const emoji = phaseEmoji[currentPhase as keyof typeof phaseEmoji] || '🔄';
        setProcessingStatus(`${emoji} ${status.overall.phase}... (${status.overall.progress}%)`);

        // Check if transcription is complete
        if (status.transcribe.completed) {
          console.log('✅ [STEP2] Transcription completed! Fetching transcript...');

          try {
            const transcriptResponse = await fetchWithRetry(
              () => getTranscript(videoId),
              3,
              'Transcript fetch'
            );

            if (transcriptResponse?.transcript?.text && transcriptResponse.transcript.text.trim().length > 0) {
              console.log('✅ [STEP2] Transcript received!');
              console.log(`📝 [STEP2] Transcript length: ${transcriptResponse.transcript.text.length} characters`);
              console.log(`📝 [STEP2] Transcript preview: ${transcriptResponse.transcript.text.substring(0, 200)}...`);

              setProcessingStatus('✅ Video processed successfully! Transcript is ready.');
              clearInterval(pollInterval);

              // TODO: Parse transcript and auto-fill form fields
              console.log('💡 [STEP2] Auto-fill functionality will be implemented in future');
            } else {
              // Transcript is empty - this is NOT an error, it's a valid result
              console.warn('⚠️ [STEP2] Transcript is empty (no speech detected in video)');
              console.log('📝 [STEP2] Will use user-filled content to extract structured information');

              setProcessingStatus('');
              setProcessingError('⚠️ No speech detected in video. Please fill in the job details manually, and we will help extract structured information.');
              clearInterval(pollInterval);

              // TODO: When user fills in content, call LLM to extract structured info
              // This will be implemented when user clicks Continue button
            }
          } catch (transcriptError: any) {
            console.error('❌ [STEP2] Failed to fetch transcript:', transcriptError);
            console.error('📝 [STEP2] Error details:', transcriptError?.message || String(transcriptError));

            // Don't show error to user, just allow manual input
            setProcessingStatus('');
            setProcessingError('⚠️ Unable to load transcript. You can fill in the job details manually.');
            clearInterval(pollInterval);
          }
        } else if (status.transcribe.failed) {
          console.error('❌ [STEP2] Transcription failed');
          console.error('📊 [STEP2] Transcribe status details:', JSON.stringify(status.transcribe, null, 2));

          // Display specific error message if available
          if (status.transcribe.errorMessage) {
            console.error('💥 [STEP2] Error message:', status.transcribe.errorMessage);

            // Analyze error message to provide user-friendly explanation
            let userFriendlyMessage = '';

            if (status.transcribe.errorMessage.includes('No transcript text') ||
                status.transcribe.errorMessage.includes('No speech detected')) {
              userFriendlyMessage = '⚠️ No speech detected in the video. Please ensure:\n' +
                                   '• You speak clearly during recording\n' +
                                   '• Microphone is not muted\n' +
                                   '• Video has sufficient audio content\n\n' +
                                   'You can fill in the job details manually.';
            } else if (status.transcribe.errorMessage.includes('AssemblyAI')) {
              userFriendlyMessage = 'The transcription service encountered an error. You can fill in the job details manually.';
            } else if (status.transcribe.errorMessage.includes('audio') || status.transcribe.errorMessage.includes('Audio')) {
              userFriendlyMessage = 'The audio file could not be processed. Please check the video quality and try again, or fill in the job details manually.';
            } else if (status.transcribe.errorMessage.includes('duration')) {
              userFriendlyMessage = 'The video duration is invalid. Please record a longer video with clear speech, or fill in the job details manually.';
            } else if (status.transcribe.errorMessage.includes('not found') || status.transcribe.errorMessage.includes('404')) {
              userFriendlyMessage = 'The audio file was not found. Please try uploading again, or fill in the job details manually.';
            } else {
              userFriendlyMessage = `Video transcription failed: ${status.transcribe.errorMessage}. You can fill in the job details manually.`;
            }

            setProcessingError(userFriendlyMessage);
          } else {
            console.error('🔍 [STEP2] No specific error message available. Possible reasons:');
            console.error('  1. ASR API call failed (AssemblyAI error)');
            console.error('  2. Audio file not accessible from R2');
            console.error('  3. Audio quality too poor');
            console.error('  4. Audio duration is 0 or invalid');
            console.error('  5. Backend Queue Consumer error');

            setProcessingError('Video transcription failed. Please check the video quality and try again, or fill in the job details manually.');
          }

          clearInterval(pollInterval);
        }

        // Check if overall processing is complete
        if (status.overall.isComplete) {
          console.log('✅ [STEP2] Overall processing complete');
          clearInterval(pollInterval);
        }

      } catch (error: any) {
        const errorMessage = error?.message || String(error);
        console.error('❌ [STEP2] Unexpected error in polling loop:', errorMessage);
        console.error('📝 [STEP2] Error type:', error?.name || 'Unknown');
        console.error('📝 [STEP2] Error stack:', error?.stack || 'No stack trace');

        // Check if it's a network error
        const isNetworkError =
          errorMessage.includes('Network request failed') ||
          errorMessage.includes('No network connection') ||
          errorMessage.includes('timeout') ||
          error?.code === 'ECONNABORTED';

        if (isNetworkError) {
          console.warn('⚠️ [STEP2] Network error detected, showing retry option');
          setProcessingStatus('');
          setProcessingError('⚠️ Network connection issue. Please check your connection and try again.');
          setShowRetryButton(true);
          clearInterval(pollInterval);
        } else {
          // Non-network error, continue polling
          setProcessingStatus(`Checking status... (${pollCount}/${maxPolls})`);
        }
      }

      // Stop polling after max attempts
      if (pollCount >= maxPolls) {
        console.warn('⚠️ [STEP2] Max polling attempts reached, stopping');
        setProcessingStatus('');
        setProcessingError('Video processing is taking longer than expected. You can fill in the job details manually.');
        clearInterval(pollInterval);
      }
    }, 5000); // Poll every 5 seconds

    // Save interval reference for cleanup
    pollingIntervalRef.current = pollInterval;

    // Cleanup on unmount
    return () => {
      console.log('🧹 [STEP2] Cleaning up polling interval');
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
    };
    END OF DISABLED CODE */
  };

  // 🔥 DISABLED: Backend API polling useEffect
  // Poll video processing status and load transcript when ready
  useEffect(() => {
    // ⚠️ BACKEND API DISABLED - Using frontend direct transcription instead
    // This useEffect is kept for reference but not executed
    return; // Early return to disable backend polling

    /* DISABLED CODE - Backend API Polling useEffect
    const videoId = recruiterFormData.videoId;

    if (!videoId) {
      console.log('ℹ️ [STEP2] No videoId found, skipping video processing check');
      return;
    }

    // Skip if we already have job title (already filled)
    if (recruiterFormData.jobTitle) {
      console.log('ℹ️ [STEP2] Job title already exists, skipping video processing check');
      return;
    }

    startPolling();

    // Cleanup on unmount
    return () => {
      console.log('🧹 [STEP2] Cleaning up on unmount');
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
    };
    END OF DISABLED CODE */
  }, []);

  // Handle direct transcription complete
  const handleTranscriptComplete = (transcript: AssemblyAITranscript, extracted?: ExtractedJobInfo, tags?: ExtractedTags) => {
    console.log('✅ [STEP2] Direct transcription complete');
    console.log('📝 [STEP2] Transcript:', transcript);
    console.log('🤖 [STEP2] Extracted info:', extracted);
    console.log('🏷️ [STEP2] Extracted tags:', tags);

    // Auto-fill form fields from extracted info (only if user hasn't filled them)
    if (extracted) {
      // Step 2 fields
      if (extracted.jobTitle && !jobTitle) {
        console.log('📝 [STEP2] Auto-filling job title:', extracted.jobTitle);
        setJobTitle(extracted.jobTitle);
      }
      if (extracted.location && !location) {
        console.log('📝 [STEP2] Auto-filling location:', extracted.location);
        setLocation(extracted.location);
      }
      if (extracted.workType && !jobType) {
        console.log('📝 [STEP2] Auto-filling work type:', extracted.workType);
        // Map extracted work type to our job type options
        const workTypeMap: Record<string, string> = {
          'full-time': 'Full-time',
          'part-time': 'Part-time',
          'contract': 'Contract',
          'internship': 'Internship',
        };
        const mappedType = workTypeMap[extracted.workType.toLowerCase()] || 'Full-time';
        setJobType(mappedType);
      }

      // Save extracted data to store for use in later steps
      // This includes description, requirements, benefits, skills, salary
      const updateData: any = {
        transcript: transcript.text,
      };

      // Only save if not already filled by user
      if (extracted.description && !recruiterFormData.description) {
        console.log('📝 [STEP2] Saving description for Step 3');
        updateData.description = extracted.description;
      }
      if (extracted.requirements && extracted.requirements.length > 0 && !recruiterFormData.requirements) {
        console.log('📝 [STEP2] Saving requirements for Step 3');
        updateData.requirements = extracted.requirements;
      }
      if (extracted.benefits && extracted.benefits.length > 0 && !recruiterFormData.benefits) {
        console.log('📝 [STEP2] Saving benefits for Step 3');
        updateData.benefits = extracted.benefits;
      }
      if (extracted.skills && extracted.skills.length > 0 && !recruiterFormData.skills) {
        console.log('📝 [STEP2] Saving skills for Step 3');
        updateData.skills = extracted.skills;
      }
      if (extracted.salary && !recruiterFormData.salaryMin) {
        console.log('📝 [STEP2] Saving salary for Step 4');
        if (extracted.salary.min) updateData.salaryMin = extracted.salary.min.toString();
        if (extracted.salary.max) updateData.salaryMax = extracted.salary.max.toString();
        if (extracted.salary.period) updateData.salaryPeriod = extracted.salary.period;
      }

      // Update store with extracted data
      if (Object.keys(updateData).length > 1) { // More than just transcript
        updateRecruiterFormData(updateData);
        console.log('✅ [STEP2] Extracted data saved to store');
      }
    }

    // Save extracted tags to store
    if (tags && Object.keys(tags).length > 0) {
      console.log('🏷️ [STEP2] Saving extracted tags to store');
      updateRecruiterFormData({ extractedTags: tags });
    }

    // Show success message
    const filledFields = [];
    if (extracted?.jobTitle) filledFields.push('Job Title');
    if (extracted?.location) filledFields.push('Location');
    if (extracted?.workType) filledFields.push('Job Type');
    if (extracted?.description) filledFields.push('Description');
    if (extracted?.requirements) filledFields.push('Requirements');
    if (extracted?.benefits) filledFields.push('Benefits');
    if (extracted?.skills) filledFields.push('Skills');
    if (extracted?.salary) filledFields.push('Salary');
    if (tags) filledFields.push('Tags');

    Alert.alert(
      'Transcription Complete',
      `Successfully transcribed ${transcript.text?.length || 0} characters.\n\n${
        filledFields.length > 0
          ? `Auto-filled: ${filledFields.join(', ')}`
          : 'Please fill in the form manually.'
      }`,
      [{ text: 'OK' }]
    );
  };

  const handleTranscriptError = (error: Error) => {
    console.error('❌ [STEP2] Direct transcription failed:', error);
    Alert.alert(
      'Transcription Failed',
      `Failed to transcribe video: ${error.message}. Please fill in the form manually.`,
      [{ text: 'OK' }]
    );
  };

  const handleContinue = () => {
    console.log('➡️ [STEP2] Continue button pressed');
    console.log('📝 [STEP2] Form data:', { jobTitle, companyName, location, jobType, contractType, workLocationType });

    // Validation
    if (!jobTitle.trim()) {
      console.warn('⚠️ [STEP2] Validation failed: Job title is empty');
      Alert.alert('Required Field', 'Please enter a job title');
      return;
    }
    if (!companyName.trim()) {
      console.warn('⚠️ [STEP2] Validation failed: Company name is empty');
      Alert.alert('Required Field', 'Please enter a company name');
      return;
    }
    if (!location.trim()) {
      console.warn('⚠️ [STEP2] Validation failed: Location is empty');
      Alert.alert('Required Field', 'Please enter a location');
      return;
    }

    // Save to store
    updateRecruiterFormData({
      jobTitle,
      companyName,
      location,
      jobType,
      contractType,
      workLocationType,
    });

    console.log('✅ [STEP2] Data saved to store');
    console.log('🎯 [STEP2] Navigating to step3-specific...');

    // Navigate to next step
    router.push('/(tabs)/post/recruiter/step3-specific' as any);
  };

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={true}
      >
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: '28%' }]} />
          </View>
          <Text style={styles.progressText}>Step 2 of 7</Text>
        </View>

        <Text style={styles.title}>General Information</Text>
        <Text style={styles.subtitle}>Provide basic information about the job offer</Text>

        {/* Network Status Indicator */}
        {!isOnline && (
          <View style={styles.networkWarningContainer}>
            <Text style={styles.networkWarningIcon}>📡</Text>
            <Text style={styles.networkWarningText}>No internet connection</Text>
          </View>
        )}

        {/* Network Retry Indicator */}
        {networkRetryCount > 0 && !showRetryButton && (
          <View style={styles.retryInfoContainer}>
            <ActivityIndicator size="small" color="#FF9500" />
            <Text style={styles.retryInfoText}>
              Network issue detected. Retrying ({networkRetryCount}/3)...
            </Text>
          </View>
        )}

        {/* Video Processing Status */}
        {processingStatus && (
          <View style={styles.statusContainer}>
            <ActivityIndicator size="small" color="#0047AB" />
            <Text style={styles.statusText}>{processingStatus}</Text>
          </View>
        )}

        {/* Processing Error */}
        {processingError && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorIcon}>ℹ️</Text>
            <Text style={styles.errorText}>{processingError}</Text>
          </View>
        )}

        {/* Manual Retry Button */}
        {showRetryButton && (
          <TouchableOpacity
            style={styles.retryButton}
            onPress={handleManualRetry}
          >
            <Text style={styles.retryButtonIcon}>🔄</Text>
            <Text style={styles.retryButtonText}>Retry Connection</Text>
          </TouchableOpacity>
        )}

        {/* Enhanced Transcription Component */}
        {recruiterFormData.videoId && recruiterFormData.streamUid && (
          <EnhancedTranscription
            streamUid={recruiterFormData.streamUid}
            videoId={recruiterFormData.videoId}
            onTranscriptComplete={handleTranscriptComplete}
            onError={handleTranscriptError}
            userInput={{
              jobTitle: jobTitle || undefined,
              location: location || undefined,
              workType: jobType?.toLowerCase() as any,
            }}
          />
        )}

        {/* Job Title */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>Job Title *</Text>
          <TextInput
            style={styles.input}
            value={jobTitle}
            onChangeText={setJobTitle}
            placeholder="e.g. Senior Software Engineer"
            placeholderTextColor="#999"
          />
        </View>

        {/* Company Name */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>Company Name *</Text>
          <TextInput
            style={styles.input}
            value={companyName}
            onChangeText={setCompanyName}
            placeholder="e.g. Tech Corp"
            placeholderTextColor="#999"
          />
        </View>

        {/* Location */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>Location *</Text>
          <TextInput
            style={styles.input}
            value={location}
            onChangeText={setLocation}
            placeholder="e.g. San Francisco, CA"
            placeholderTextColor="#999"
          />
        </View>

        {/* Job Type */}
        <RadioButtonGroup
          label="Job Type"
          options={['Full-time', 'Part-time', 'Contract', 'Internship']}
          selectedValue={jobType}
          onValueChange={setJobType}
        />

        {/* Contract Type */}
        <RadioButtonGroup
          label="Contract Type"
          options={['Permanent', 'Temporary', 'Fixed-term']}
          selectedValue={contractType}
          onValueChange={setContractType}
        />

        {/* Work Location Type */}
        <RadioButtonGroup
          label="Work Location"
          options={['On-site', 'Remote', 'Hybrid']}
          selectedValue={workLocationType}
          onValueChange={setWorkLocationType}
        />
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
          onPress={handleContinue}
        >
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
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    backgroundColor: '#F0F7FF',
    borderRadius: 8,
    marginBottom: 16,
    gap: 8,
  },
  statusText: {
    fontSize: 14,
    color: '#0047AB',
    flex: 1,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    backgroundColor: '#FFF9E6',
    borderRadius: 8,
    marginBottom: 16,
    gap: 8,
  },
  errorIcon: {
    fontSize: 18,
  },
  errorText: {
    fontSize: 14,
    color: '#856404',
    flex: 1,
    lineHeight: 20,
  },
  networkWarningContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#FFE5E5',
    borderRadius: 8,
    marginBottom: 16,
    gap: 8,
  },
  networkWarningIcon: {
    fontSize: 18,
  },
  networkWarningText: {
    fontSize: 14,
    color: '#D32F2F',
    fontWeight: '600',
    flex: 1,
  },
  retryInfoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#FFF3E0',
    borderRadius: 8,
    marginBottom: 16,
    gap: 8,
  },
  retryInfoText: {
    fontSize: 14,
    color: '#E65100',
    flex: 1,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    backgroundColor: '#0047AB',
    borderRadius: 12,
    marginBottom: 16,
    gap: 8,
  },
  retryButtonIcon: {
    fontSize: 20,
  },
  retryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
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
  // 🔥 REMOVED: Picker styles - now using RadioButtonGroup component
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
  // 🔥 REMOVED: Old transcription styles - now using EnhancedTranscription component
});

