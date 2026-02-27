import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColor } from '@/components/Themed';
import { useTranslation } from '@/src/i18n';
import { useResumeStore } from '@/src/store/resume-store';
import { usePostStore } from '@/src/store/post-store';
import { cvApiService } from '@/src/services/cv-api';

export default function UploadCVScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const [selectedFile, setSelectedFile] = useState<any>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [extractedText, setExtractedText] = useState<string>('');
  const [showTextModal, setShowTextModal] = useState(false);
  const [analysisComplete, setAnalysisComplete] = useState(false);
  const [createdResumeId, setCreatedResumeId] = useState<string | null>(null);
  const [textExtractionFailed, setTextExtractionFailed] = useState(false);

  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const mutedColor = useThemeColor({}, 'mutedText');
  const cardColor = useThemeColor({}, 'card');
  const primaryColor = useThemeColor({}, 'primary');
  const borderColor = useThemeColor({}, 'border');

  const { addResume, setCurrentResume, currentResume } = useResumeStore();
  const { setHasUnsavedChanges } = usePostStore();

  // 从 currentResume 恢复已上传的文件状态（从其他步骤返回时）
  useEffect(() => {
    if (currentResume) {
      // 恢复文件信息
      if (currentResume.fileName && currentResume.fileUri) {
        setSelectedFile({
          name: currentResume.fileName,
          uri: currentResume.fileUri,
        });
        setAnalysisComplete(true);
        setCreatedResumeId(currentResume.id);
      }
    }
  }, [currentResume?.id]);

  const handleUploadCV = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        // 支持 PDF、Word 文档、图片文件
        type: [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'image/jpeg',
          'image/png',
          'image/webp',
        ],
        copyToCacheDirectory: true,
      });

      if (result.canceled) {
        return;
      }

      if (result.assets && result.assets.length > 0) {
        const file = result.assets[0];
        setSelectedFile(file);
        // 重置分析状态（选择新文件时）
        setAnalysisComplete(false);
        setExtractedText('');
        setCreatedResumeId(null);
        console.log('Selected file:', file);
      }
    } catch (error) {
      console.error('Error picking document:', error);
      Alert.alert('Error', 'Failed to pick document');
    }
  };

  const handleAnalyzeCV = async () => {
    if (!selectedFile) {
      Alert.alert(t('cv.noFileSelected'), t('cv.pleaseUploadCV'));
      return;
    }

    setIsAnalyzing(true);
    setAnalysisComplete(false);
    setTextExtractionFailed(false);

    try {
      // =====================================================
      // Typical Client Flow (按照 API_CVEX_USAGE_GUIDE.md):
      // 1. POST /api/upload - 上传文件
      // 2. GET /api/text/{resume_id} - 获取提取的原文本
      // 3. GET /api/results/{resume_id} - 获取结构化数据
      // 4. POST /api/bio/generate/{resume_id} - 生成 bio
      // 5. POST /api/tags/{resume_id} - 提取 categorized tags
      // =====================================================

      // Step 1: Upload file to CV analysis API
      console.log('[ANALYZE] ========== Step 1: Upload File ==========');
      console.log('[ANALYZE] File:', selectedFile.name);
      console.log('[ANALYZE] URI:', selectedFile.uri);
      console.log('[ANALYZE] MIME:', selectedFile.mimeType);

      // 使用 uploadFromUri 方法（React Native 中更可靠）
      // 新 API 返回格式: { success: true, docId: string, status: "done", result: ExtractResult }
      const uploadResult = await cvApiService.uploadFromUri(
        selectedFile.uri,
        selectedFile.name,
        selectedFile.mimeType
      );
      console.log('[ANALYZE] Upload result:', JSON.stringify(uploadResult, null, 2));

      if (!uploadResult.success) {
        throw new Error(`Upload failed: ${uploadResult.error || 'Unknown error'}`);
      }

      // 新 API 直接返回 docId 和 result
      const resumeId = uploadResult.docId!;
      const cvResult = uploadResult.result;
      console.log('[ANALYZE] Resume ID (docId):', resumeId);

      // Step 2: Get extracted text
      // 新 API 同步返回结果，文本存储在 R2，需要单独获取
      console.log('[ANALYZE] ========== Step 2: Get Text ==========');
      let rawText = '';

      // 从 R2 获取提取的文本
      if (cvResult?.storage?.text?.r2Key) {
        console.log('[ANALYZE] Text stored at:', cvResult.storage.text.r2Key);
        try {
          const textResponse = await cvApiService.getText(resumeId);
          if (textResponse.text && textResponse.text.length > 0) {
            rawText = textResponse.text;
            setExtractedText(rawText);
            console.log('[ANALYZE] Text fetched from R2, length:', rawText.length);
          }
        } catch (textError) {
          console.error('[ANALYZE] Failed to fetch text:', textError);
        }
      }

      // 如果仍然没有文本，标记为失败
      if (!rawText || rawText.length === 0) {
        console.warn('[ANALYZE] Text extraction failed or returned empty');
        setTextExtractionFailed(true);
        setExtractedText('[Text extraction failed. The file may be an image-based PDF, encrypted, or there was a processing error.]');
      }

      // Step 3: 新 API 已经在 uploadResult 中返回了完整的结构化结果
      // 新 API 格式: { extracted: { en: {...}, fr: {...}, ... }, bio: { en: "...", ... }, tags: { en: [], ... } }
      console.log('[ANALYZE] ========== Step 3: Get Results ==========');
      console.log('[ANALYZE] CV Result (raw):', JSON.stringify(cvResult, null, 2));

      // 从多语言格式中提取英文数据（默认使用检测到的语言）
      const detectedLang = cvResult?.lang_detected || 'en';
      const extractedData = cvResult?.extracted?.[detectedLang] || cvResult?.extracted?.en || {} as any;
      console.log('[ANALYZE] Detected language:', detectedLang);
      console.log('[ANALYZE] Extracted data:', JSON.stringify(extractedData, null, 2));

      // Step 4: 新 API 已经包含 bio
      console.log('[ANALYZE] ========== Step 4: Get Bio ==========');
      let generatedBio = cvResult?.bio?.en || cvResult?.bio?.[detectedLang] || '';
      console.log('[ANALYZE] Bio from result:', generatedBio?.substring(0, 100));

      // Step 5: 新 API 已经包含 tags
      console.log('[ANALYZE] ========== Step 5: Get Tags ==========');
      const tagsData: { tags: { skills: string[]; languages: string[]; certifications: string[] } } = {
        tags: {
          skills: cvResult?.tags?.[detectedLang] || cvResult?.tags?.en || [],
          languages: [], // 新 API 没有单独的 languages 字段
          certifications: extractedData?.certifications || [],
        }
      };
      console.log('[ANALYZE] Tags from result:', JSON.stringify(tagsData, null, 2));

      // Step 6: Create resume with parsed data
      console.log('[ANALYZE] ========== Step 6: Create Resume ==========');

      // Helper to get experience data
      const getExperience = () => {
        const exp = extractedData?.experience || [];
        return exp.map((e: any) => ({
          title: e.title || e.position || '',
          company: e.company || e.employer || '',
          location: e.location || '',
          startDate: e.startDate || e.start_date || e.from || e.duration?.split('-')[0]?.trim() || '',
          endDate: e.endDate || e.end_date || e.to || e.duration?.split('-')[1]?.trim() || '',
          description: e.description || e.responsibilities?.join(', ') || '',
          responsibilities: e.responsibilities || [],
        }));
      };

      // Helper to get education data
      const getEducation = () => {
        const edu = extractedData?.education || [];
        return edu.map((e: any) => ({
          school: e.school || e.institution || e.university || '',
          degree: e.degree || '',
          field: e.field || e.major || e.study || '',
          location: e.location || '',
          startDate: e.startDate || e.start_date || e.from || '',
          endDate: e.endDate || e.end_date || e.to || e.year || '',
          gpa: e.gpa || '',
        }));
      };

      // Helper to get languages (use tags if available)
      const getLanguages = () => {
        // First try to use languages from tags API
        if (tagsData?.tags?.languages && tagsData.tags.languages.length > 0) {
          return tagsData.tags.languages.map((lang: string) => ({
            language: lang,
            proficiency: 'intermediate',
          }));
        }
        // Fallback to results API languages
        const langs = extractedData?.languages || [];
        if (Array.isArray(langs)) {
          return langs.map((l: any) => {
            if (typeof l === 'string') {
              return { language: l, proficiency: 'intermediate' };
            }
            return {
              language: l.language || l.name || '',
              proficiency: l.proficiency || l.level || 'intermediate',
            };
          });
        }
        return [];
      };

      // Get skills (use tags if available, fallback to results)
      const getSkills = () => {
        if (tagsData?.tags?.skills && tagsData.tags.skills.length > 0) {
          return tagsData.tags.skills;
        }
        return extractedData?.skills || [];
      };

      const personalInfo = {
        name: extractedData?.name,
        email: extractedData?.email,
        phone: extractedData?.phone,
        location: extractedData?.address || extractedData?.location,
      };
      const experience = getExperience();
      const education = getEducation();
      const languages = getLanguages();
      const skills = getSkills();
      const summary = extractedData?.profile || extractedData?.summary || '';

      // 保存所有抽取的原始数据用于 JSON 存储
      const allExtractedData = {
        ...extractedData,
        rawText,
        tags: tagsData?.tags || {},
        cvApiResumeId: resumeId, // 保存 CV API 的 resume_id 用于后续删除
      };

      // 获取应聘职位名称
      const positionApplied = extractedData?.position_applied || '';

      const newResume = {
        id: Date.now().toString(),
        title: positionApplied || 'My Resume', // 标题使用应聘职位名称，而不是姓名
        fileName: selectedFile.name,
        fileUri: selectedFile.uri,
        status: 'draft' as const,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        currentStep: 2,
        personalInfo,
        summary,
        bio: generatedBio || summary,
        positionApplied, // 应聘职位名称
        experience,
        education,
        skills,
        languages,
        certifications: extractedData?.certifications || tagsData?.tags?.certifications || [],
        extractedText: rawText, // 保存提取的原文文本
        cvApiResumeId: resumeId, // 保存 CV API 的 resume_id
        extractedData: allExtractedData,
      };

      console.log('New resume created:', JSON.stringify(newResume, null, 2));

      addResume(newResume);
      setCurrentResume(newResume);
      setCreatedResumeId(newResume.id);
      setHasUnsavedChanges(true);
      setAnalysisComplete(true);
      setIsAnalyzing(false);

      const experienceCount = experience?.length || 0;
      const educationCount = education?.length || 0;

      // 显示分析结果，但始终按步骤顺序进行编辑
      Alert.alert(
        'Success',
        `CV analyzed successfully!\n\nFound:\n• ${experienceCount} work experience(s)\n• ${educationCount} education(s)\n\nPlease review and edit your information step by step.`,
        [
          {
            text: 'OK',
            onPress: () => {
              // 跳转到 step1-personal-info，先确认个人信息
              router.push(`/(tabs)/post/candidate/step1-personal-info?resumeId=${newResume.id}` as any);
            },
          },
        ]
      );
    } catch (error) {
      console.error('Error analyzing CV:', error);
      setIsAnalyzing(false);
      Alert.alert(
        'Error',
        error instanceof Error ? error.message : 'Failed to analyze CV'
      );
    }
  };

  const handleSkip = () => {
    // Create empty resume if not already created
    if (!createdResumeId && !currentResume) {
      const newResume = {
        id: Date.now().toString(),
        title: 'My Resume',
        fileName: '',
        status: 'draft' as const,
        currentStep: 2,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      addResume(newResume);
      setCurrentResume(newResume);
      setHasUnsavedChanges(true);
      router.push(`/(tabs)/post/candidate/step1-personal-info?resumeId=${newResume.id}` as any);
    } else {
      const resumeId = createdResumeId || currentResume?.id;
      router.push(`/(tabs)/post/candidate/step1-personal-info?resumeId=${resumeId}` as any);
    }
  };

  const handleNext = () => {
    const resumeId = createdResumeId || currentResume?.id;
    if (!resumeId) {
      // Create empty resume if no CV was analyzed
      const newResume = {
        id: Date.now().toString(),
        title: 'My Resume',
        fileName: '',
        status: 'draft' as const,
        currentStep: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      addResume(newResume);
      setCurrentResume(newResume);
      setHasUnsavedChanges(true);
      router.push(`/(tabs)/post/candidate/step1-personal-info?resumeId=${newResume.id}` as any);
    } else {
      router.push(`/(tabs)/post/candidate/step1-personal-info?resumeId=${resumeId}` as any);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      > 
        {/* Header - 只保留副标题说明文字，标题已在页面标题栏显示 */}
        <View style={styles.header}>
          <Text style={[styles.subtitle, { color: mutedColor }]}>
            {t('cv.uploadSubtitle')}
          </Text>
        </View>

        {/* Upload Area */}
        <TouchableOpacity
          style={[styles.uploadArea, { backgroundColor: cardColor }]}
          onPress={handleUploadCV}
          activeOpacity={0.7}
          disabled={isAnalyzing}
        >
          <View style={styles.uploadIcon}>
            <Ionicons name="cloud-upload-outline" size={64} color={primaryColor} />
          </View>

          {selectedFile ? (
            <View style={styles.fileInfo}>
              <Ionicons name="document-text" size={32} color={primaryColor} />
              <Text style={[styles.fileName, { color: textColor }]}>{selectedFile.name}</Text>
              <Text style={[styles.fileSize, { color: mutedColor }]}>
                {(selectedFile.size! / 1024).toFixed(2)} KB
              </Text>
            </View>
          ) : (
            <>
              <Text style={[styles.uploadText, { color: textColor }]}>
                {t('cv.tapToUpload')}
              </Text>
              <Text style={[styles.uploadHint, { color: mutedColor }]}>
                {t('cv.supportedFormats')}
              </Text>
            </>
          )}
        </TouchableOpacity>

        {/* Change File & Analyze CV Buttons */}
        {selectedFile && !isAnalyzing && (
          <View style={styles.actionButtonsContainer}>
            <TouchableOpacity
              style={styles.changeFileButton}
              onPress={handleUploadCV}
            >
              <Text style={[styles.changeFileText, { color: primaryColor }]}>
                {t('cv.changeFile')}
              </Text>
            </TouchableOpacity>

            {/* Analyze Button and View Text Button on the same row */}
            <View style={styles.analyzeRow}>
              <TouchableOpacity
                style={[styles.analyzeCVButton, { backgroundColor: primaryColor }]}
                onPress={handleAnalyzeCV}
                disabled={isAnalyzing}
              >
                {isAnalyzing ? (
                  <>
                    <Ionicons name="hourglass-outline" size={20} color="#FFFFFF" />
                    <Text style={styles.analyzeCVButtonText}>Analyzing...</Text>
                  </>
                ) : analysisComplete ? (
                  <>
                    <Ionicons name="refresh" size={20} color="#FFFFFF" />
                    <Text style={styles.analyzeCVButtonText}>Re-analyze CV</Text>
                  </>
                ) : (
                  <>
                    <Ionicons name="scan" size={20} color="#FFFFFF" />
                    <Text style={styles.analyzeCVButtonText}>{t('cv.analyzeCV')}</Text>
                  </>
                )}
              </TouchableOpacity>

              {/* View Extracted Text Button - icon only, enabled after analysis */}
              <TouchableOpacity
                style={[
                  styles.viewTextIconButton,
                  {
                    borderColor: analysisComplete ? primaryColor : mutedColor,
                    opacity: analysisComplete ? 1 : 0.4,
                  },
                ]}
                onPress={() => setShowTextModal(true)}
                disabled={!analysisComplete}
              >
                <Ionicons
                  name="document-text-outline"
                  size={22}
                  color={analysisComplete ? primaryColor : mutedColor}
                />
              </TouchableOpacity>
            </View>
          </View>
        )}



        {/* Analysis Status */}
        {isAnalyzing && (
          <View style={[styles.analysisStatus, { backgroundColor: cardColor }]}>
            <ActivityIndicator size="small" color={primaryColor} />
            <Text style={[styles.analysisText, { color: textColor }]}>
              {t('cv.analyzingCV')}
            </Text>
          </View>
        )}

        {/* Analysis Complete Status */}
        {analysisComplete && (
          <View style={[styles.analysisStatus, { backgroundColor: '#10B98120' }]}>
            <Ionicons name="checkmark-circle" size={24} color="#10B981" />
            <Text style={[styles.analysisText, { color: '#10B981' }]}>
              CV analyzed! Data auto-filled into next steps.
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Bottom Buttons */}
      <View style={[styles.bottomButtons, { backgroundColor }]}>
        <TouchableOpacity
          style={[styles.skipButton, { borderColor: mutedColor }]}
          onPress={handleSkip}
          disabled={isAnalyzing}
        >
          <Text style={[styles.skipButtonText, { color: mutedColor }]}>
            {t('cv.skipUpload')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.nextButton,
            { backgroundColor: primaryColor },
            isAnalyzing && styles.disabledButton,
          ]}
          onPress={handleNext}
          disabled={isAnalyzing}
        >
          <Text style={styles.nextButtonText}>Next</Text>
          <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* Text Modal */}
      <Modal
        visible={showTextModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowTextModal(false)}
      >
        <View style={[styles.modalContainer, { backgroundColor }]}>
          <View style={[styles.modalHeader, { borderBottomColor: borderColor }]}>
            <Text style={[styles.modalTitle, { color: textColor }]}>
              Extracted Text
            </Text>
            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setShowTextModal(false)}
            >
              <Ionicons name="close" size={24} color={textColor} />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.modalContent}>
            {textExtractionFailed && (
              <View style={[styles.textExtractionWarning, { backgroundColor: '#FFF3CD', borderColor: '#FFC107' }]}>
                <Ionicons name="warning" size={20} color="#856404" />
                <Text style={[styles.warningText, { color: '#856404' }]}>
                  Text extraction may have failed. The file might be an image-based PDF or encrypted.
                </Text>
              </View>
            )}
            <Text style={[styles.extractedText, { color: textColor }]}>
              {extractedText || 'No text extracted yet.'}
            </Text>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  header: {
    marginBottom: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 24,
  },
  uploadArea: {
    borderRadius: 16,
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: '#E5E5E5',
    borderStyle: 'dashed',
    minHeight: 220,
  },
  uploadIcon: {
    marginBottom: 16,
  },
  fileInfo: {
    alignItems: 'center',
    gap: 8,
  },
  fileName: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  fileSize: {
    fontSize: 14,
  },
  uploadText: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  uploadHint: {
    fontSize: 14,
    textAlign: 'center',
  },
  actionButtonsContainer: {
    alignItems: 'center',
    marginTop: 16,
    gap: 12,
  },
  changeFileButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  changeFileText: {
    fontSize: 15,
    fontWeight: '600',
  },
  analyzeCVButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 8,
  },
  analyzeCVButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  analyzeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  viewTextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    borderWidth: 1,
    gap: 8,
  },
  viewTextIconButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 44,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
  },
  viewTextButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  analysisStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    marginTop: 20,
    gap: 12,
  },
  analysisText: {
    fontSize: 15,
    fontWeight: '600',
  },
  bottomButtons: {
    flexDirection: 'row',
    padding: 20,
    paddingBottom: 12,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  skipButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  nextButton: {
    flex: 1,
    flexDirection: 'row',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  nextButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  disabledButton: {
    opacity: 0.5,
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  modalCloseButton: {
    padding: 4,
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  textExtractionWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 16,
    gap: 8,
  },
  warningText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  extractedText: {
    fontSize: 14,
    lineHeight: 22,
  },
});

