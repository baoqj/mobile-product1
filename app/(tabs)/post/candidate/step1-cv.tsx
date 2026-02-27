import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColor } from '@/components/Themed';
import { usePostStore } from '@/src/store/post-store';

export default function Step1CVScreen() {
  const router = useRouter();
  const backgroundColor = useThemeColor({}, 'background');
  const { updateCandidateFormData } = usePostStore();
  const [selectedFile, setSelectedFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleUploadCV = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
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
        console.log('Selected file:', file);
      }
    } catch (error) {
      console.error('Error picking document:', error);
      Alert.alert('Error', 'Failed to pick document');
    }
  };

  const handleContinue = () => {
    if (!selectedFile) {
      Alert.alert('No file selected', 'Please upload your CV to continue');
      return;
    }

    // 保存 CV 信息到 store
    updateCandidateFormData({
      cvUri: selectedFile.uri,
      cvFileName: selectedFile.name,
    });

    // TODO: Upload file to server
    setIsUploading(true);

    // Simulate upload
    setTimeout(() => {
      setIsUploading(false);
      router.push('/(tabs)/post/candidate/step2-position' as any);
    }, 1500);
  };

  const handleSkip = () => {
    router.push('/(tabs)/post/candidate/step2-position' as any);
  };

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <ScrollView 
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
      >
        {/* Progress indicator */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: '14%' }]} />
          </View>
          <Text style={styles.progressText}>Step 1 of 7</Text>
        </View>

        {/* 提示文字（去掉标题，因为页面标题栏已有） */}
        <Text style={styles.subtitle}>
          Upload your resume to help us create your profile faster
        </Text>

        {/* Upload area */}
        <TouchableOpacity
          style={styles.uploadArea}
          onPress={handleUploadCV}
          activeOpacity={0.7}
        >
          <View style={styles.uploadIcon}>
            <Ionicons name="cloud-upload-outline" size={64} color="#0047AB" />
          </View>
          
          {selectedFile ? (
            <View style={styles.fileInfo}>
              <Ionicons name="document-text" size={24} color="#0047AB" />
              <Text style={styles.fileName}>{selectedFile.name}</Text>
              <Text style={styles.fileSize}>
                {(selectedFile.size! / 1024).toFixed(2)} KB
              </Text>
            </View>
          ) : (
            <>
              <Text style={styles.uploadText}>Tap to upload your CV</Text>
              <Text style={styles.uploadHint}>
                Supported formats: PDF, DOC, DOCX, JPG, PNG, WEBP
              </Text>
            </>
          )}
        </TouchableOpacity>

        {selectedFile && (
          <TouchableOpacity
            style={styles.changeFileButton}
            onPress={handleUploadCV}
          >
            <Text style={styles.changeFileText}>Change file</Text>
          </TouchableOpacity>
        )}

        {/* Tips */}
        <View style={styles.tipsContainer}>
          <Text style={styles.tipsTitle}>💡 Tips:</Text>
          <Text style={styles.tipItem}>• Make sure your CV is up to date</Text>
          <Text style={styles.tipItem}>• Include your contact information</Text>
          <Text style={styles.tipItem}>• Highlight your key skills and experience</Text>
        </View>

        {/* Bottom buttons - 在 ScrollView 内部，非固定 */}
        <View style={styles.bottomButtons}>
          <TouchableOpacity
            style={styles.skipButton}
            onPress={handleSkip}
            activeOpacity={0.7}
          >
            <Text style={styles.skipButtonText}>Skip</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.continueButton, !selectedFile && styles.continueButtonDisabled]}
            onPress={handleContinue}
            activeOpacity={0.8}
            disabled={isUploading}
          >
            <Text style={styles.continueButtonText}>
              {isUploading ? 'Uploading...' : 'Continue'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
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
    paddingBottom: 20,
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
  uploadArea: {
    borderWidth: 2,
    borderColor: '#0047AB',
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFF',
    marginBottom: 16,
  },
  uploadIcon: {
    marginBottom: 16,
  },
  uploadText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0047AB',
    marginBottom: 8,
  },
  uploadHint: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  fileInfo: {
    alignItems: 'center',
  },
  fileName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginTop: 8,
    marginBottom: 4,
  },
  fileSize: {
    fontSize: 14,
    color: '#666',
  },
  changeFileButton: {
    alignSelf: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  changeFileText: {
    fontSize: 14,
    color: '#0047AB',
    fontWeight: '600',
  },
  tipsContainer: {
    backgroundColor: '#FFF9E6',
    borderRadius: 12,
    padding: 16,
    marginTop: 24,
  },
  tipsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 12,
  },
  tipItem: {
    fontSize: 14,
    color: '#666',
    marginBottom: 6,
    lineHeight: 20,
  },
  bottomButtons: {
    flexDirection: 'row',
    marginTop: 32,
    gap: 12,
  },
  skipButton: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#E5E5E5',
  },
  skipButtonText: {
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
    justifyContent: 'center',
  },
  continueButtonDisabled: {
    backgroundColor: '#CCCCCC',
  },
  continueButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});

