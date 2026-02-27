/**
 * AI Message Assistant Component
 * Helps recruiters generate personalized messages for candidates
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  generateChatMessage,
  type MessageIntent,
  type MessageTone,
  type AIChatMessageContext,
  MESSAGE_INTENT_LABELS,
  MESSAGE_TONE_LABELS,
} from '@/src/services/groq-ai';

// Props for the AI Message Assistant
export interface AIMessageAssistantProps {
  visible: boolean;
  onClose: () => void;
  onInsertMessage: (message: string) => void;
  jobContext: {
    title: string;
    department?: string;
    location?: string;
    salary?: string;
  };
  companyContext: {
    name: string;
  };
  candidateContext: {
    name: string;
    experienceSummary?: string;
  };
  applicationStatus?: string;
  language?: string;
}

// Intent button component
const IntentButton: React.FC<{
  intent: MessageIntent;
  selected: boolean;
  onPress: () => void;
  language: string;
}> = ({ intent, selected, onPress, language }) => {
  const label = language === 'zh' 
    ? MESSAGE_INTENT_LABELS[intent].zh 
    : MESSAGE_INTENT_LABELS[intent].en;
  
  return (
    <TouchableOpacity
      style={[styles.intentButton, selected && styles.intentButtonSelected]}
      onPress={onPress}
    >
      <Text style={[styles.intentButtonText, selected && styles.intentButtonTextSelected]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
};

// Tone button component
const ToneButton: React.FC<{
  tone: MessageTone;
  selected: boolean;
  onPress: () => void;
  language: string;
}> = ({ tone, selected, onPress, language }) => {
  const label = language === 'zh' 
    ? MESSAGE_TONE_LABELS[tone].zh 
    : MESSAGE_TONE_LABELS[tone].en;
  
  return (
    <TouchableOpacity
      style={[styles.toneButton, selected && styles.toneButtonSelected]}
      onPress={onPress}
    >
      <Text style={[styles.toneButtonText, selected && styles.toneButtonTextSelected]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
};

export function AIMessageAssistant({
  visible,
  onClose,
  onInsertMessage,
  jobContext,
  companyContext,
  candidateContext,
  applicationStatus,
  language = 'en',
}: AIMessageAssistantProps) {
  const [selectedIntent, setSelectedIntent] = useState<MessageIntent>('follow_up');
  const [selectedTone, setSelectedTone] = useState<MessageTone>('professional');
  const [customNote, setCustomNote] = useState('');
  const [generatedMessage, setGeneratedMessage] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const intents: MessageIntent[] = [
    'interview_invitation',
    'shortlisted',
    'follow_up',
    'request_info',
    'encouragement',
    'offer_discussion',
    'hired',
    'rejection',
  ];

  const tones: MessageTone[] = ['professional', 'friendly', 'formal', 'brief'];

  const handleGenerate = useCallback(async () => {
    setIsGenerating(true);
    setError(null);
    setGeneratedMessage('');

    try {
      const context: AIChatMessageContext = {
        job: jobContext,
        company: companyContext,
        candidate: candidateContext,
        applicationStatus,
        intent: selectedIntent,
        tone: selectedTone,
        customNote: customNote.trim() || undefined,
        language,
      };

      const result = await generateChatMessage(context);
      setGeneratedMessage(result.message);
    } catch (err) {
      console.error('Failed to generate message:', err);
      setError(language === 'zh' ? '生成消息失败，请重试' : 'Failed to generate message. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  }, [jobContext, companyContext, candidateContext, applicationStatus, selectedIntent, selectedTone, customNote, language]);

  const handleInsert = useCallback(() => {
    if (generatedMessage) {
      onInsertMessage(generatedMessage);
      onClose();
      // Reset state
      setGeneratedMessage('');
      setCustomNote('');
    }
  }, [generatedMessage, onInsertMessage, onClose]);

  const handleRegenerate = useCallback(() => {
    handleGenerate();
  }, [handleGenerate]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {language === 'zh' ? '✨ AI 消息助手' : '✨ AI Message Assistant'}
          </Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Context Info */}
          <View style={styles.contextCard}>
            <Text style={styles.contextLabel}>
              {language === 'zh' ? '发送给' : 'Sending to'}
            </Text>
            <Text style={styles.contextValue}>{candidateContext.name}</Text>
            <Text style={styles.contextLabel}>
              {language === 'zh' ? '职位' : 'Position'}
            </Text>
            <Text style={styles.contextValue}>
              {jobContext.title} @ {companyContext.name}
            </Text>
          </View>

          {/* Intent Selection */}
          <Text style={styles.sectionTitle}>
            {language === 'zh' ? '消息意图' : 'Message Intent'}
          </Text>
          <View style={styles.intentGrid}>
            {intents.map((intent) => (
              <IntentButton
                key={intent}
                intent={intent}
                selected={selectedIntent === intent}
                onPress={() => setSelectedIntent(intent)}
                language={language}
              />
            ))}
          </View>

          {/* Tone Selection */}
          <Text style={styles.sectionTitle}>
            {language === 'zh' ? '语调风格' : 'Tone Style'}
          </Text>
          <View style={styles.toneRow}>
            {tones.map((tone) => (
              <ToneButton
                key={tone}
                tone={tone}
                selected={selectedTone === tone}
                onPress={() => setSelectedTone(tone)}
                language={language}
              />
            ))}
          </View>

          {/* Custom Note */}
          <Text style={styles.sectionTitle}>
            {language === 'zh' ? '附加说明（可选）' : 'Additional Notes (Optional)'}
          </Text>
          <TextInput
            style={styles.customNoteInput}
            placeholder={language === 'zh' ? '例如：提及候选人的特定技能...' : 'e.g., mention specific skills...'}
            placeholderTextColor="#999"
            value={customNote}
            onChangeText={setCustomNote}
            multiline
            numberOfLines={2}
          />

          {/* Generate Button */}
          <TouchableOpacity
            style={[styles.generateButton, isGenerating && styles.generateButtonDisabled]}
            onPress={handleGenerate}
            disabled={isGenerating}
          >
            {isGenerating ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Ionicons name="sparkles" size={20} color="#fff" />
                <Text style={styles.generateButtonText}>
                  {language === 'zh' ? '生成消息' : 'Generate Message'}
                </Text>
              </>
            )}
          </TouchableOpacity>

          {/* Error Message */}
          {error && (
            <View style={styles.errorContainer}>
              <Ionicons name="alert-circle" size={16} color="#dc3545" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {/* Generated Message Preview */}
          {generatedMessage && (
            <View style={styles.previewContainer}>
              <Text style={styles.previewLabel}>
                {language === 'zh' ? '生成的消息' : 'Generated Message'}
              </Text>
              <View style={styles.previewCard}>
                <Text style={styles.previewText}>{generatedMessage}</Text>
              </View>

              {/* Action Buttons */}
              <View style={styles.actionRow}>
                <TouchableOpacity style={styles.regenerateButton} onPress={handleRegenerate}>
                  <Ionicons name="refresh" size={18} color="#6366f1" />
                  <Text style={styles.regenerateButtonText}>
                    {language === 'zh' ? '重新生成' : 'Regenerate'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.insertButton} onPress={handleInsert}>
                  <Ionicons name="checkmark" size={18} color="#fff" />
                  <Text style={styles.insertButtonText}>
                    {language === 'zh' ? '插入消息' : 'Insert Message'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  closeButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  headerSpacer: {
    width: 32,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  contextCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  contextLabel: {
    fontSize: 12,
    color: '#6c757d',
    marginBottom: 2,
  },
  contextValue: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#495057',
    marginBottom: 12,
  },
  intentGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  intentButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#dee2e6',
  },
  intentButtonSelected: {
    backgroundColor: '#6366f1',
    borderColor: '#6366f1',
  },
  intentButtonText: {
    fontSize: 13,
    color: '#495057',
  },
  intentButtonTextSelected: {
    color: '#fff',
    fontWeight: '500',
  },
  toneRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  toneButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#dee2e6',
    alignItems: 'center',
  },
  toneButtonSelected: {
    backgroundColor: '#e0e7ff',
    borderColor: '#6366f1',
  },
  toneButtonText: {
    fontSize: 13,
    color: '#495057',
  },
  toneButtonTextSelected: {
    color: '#6366f1',
    fontWeight: '500',
  },
  customNoteInput: {
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#dee2e6',
    padding: 12,
    fontSize: 14,
    color: '#333',
    minHeight: 60,
    textAlignVertical: 'top',
    marginBottom: 20,
  },
  generateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#6366f1',
    borderRadius: 12,
    paddingVertical: 14,
    gap: 8,
  },
  generateButtonDisabled: {
    opacity: 0.7,
  },
  generateButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    padding: 12,
    backgroundColor: '#fff5f5',
    borderRadius: 8,
  },
  errorText: {
    fontSize: 13,
    color: '#dc3545',
  },
  previewContainer: {
    marginTop: 20,
  },
  previewLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#495057',
    marginBottom: 8,
  },
  previewCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e0e7ff',
  },
  previewText: {
    fontSize: 15,
    color: '#333',
    lineHeight: 22,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
    marginBottom: 32,
  },
  regenerateButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#6366f1',
    gap: 6,
  },
  regenerateButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6366f1',
  },
  insertButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10b981',
    borderRadius: 10,
    paddingVertical: 12,
    gap: 6,
  },
  insertButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#fff',
  },
});

