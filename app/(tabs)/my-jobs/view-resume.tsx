/**
 * View Resume Screen (Read-only)
 * 只读简历查看页面 - 用于查看已提交的申请中的简历
 */

import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { router, useLocalSearchParams, Stack } from 'expo-router';
import { useResumeStore } from '@/src/store/resume-store';
import { useApplicationStore } from '@/src/store/application-store';
import { useThemeColor } from '@/components/Themed';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Video, ResizeMode } from 'expo-av';

export default function ViewResumeScreen() {
  const { resumeId, applicationId } = useLocalSearchParams<{ resumeId?: string; applicationId?: string }>();
  const { resumes } = useResumeStore();
  const { myApplications } = useApplicationStore();
  const insets = useSafeAreaInsets();

  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const primaryColor = useThemeColor({}, 'tint');
  const cardColor = useThemeColor({}, 'card');
  const borderColor = useThemeColor({}, 'border');
  const mutedColor = useThemeColor({}, 'mutedText');

  // Get resume data - either from resumeId or from application's profileSnapshot
  let resumeData: any = null;
  
  if (resumeId) {
    // Find resume by ID (including soft-deleted ones)
    resumeData = resumes.find(r => r.id === resumeId);
  } else if (applicationId) {
    // Get from application's profileSnapshot
    const application = myApplications.find(app => app.id === applicationId);
    if (application?.profileSnapshot) {
      resumeData = typeof application.profileSnapshot === 'string' 
        ? JSON.parse(application.profileSnapshot) 
        : application.profileSnapshot;
    }
  }

  if (!resumeData) {
    return (
      <View style={[styles.container, { backgroundColor }]}>
        <Stack.Screen options={{ headerTitle: 'Resume Not Found' }} />
        <View style={styles.emptyContainer}>
          <Ionicons name="document-outline" size={64} color={mutedColor} />
          <Text style={[styles.emptyText, { color: mutedColor }]}>Resume not found</Text>
          <TouchableOpacity style={[styles.backButton, { backgroundColor: primaryColor }]} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const { positionApplied, personalInfo, bio, skills, experience, education, languages, videoUri, fileName } = resumeData;

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <Stack.Screen options={{ headerTitle: positionApplied || 'Resume Details', headerBackTitle: 'Back' }} />

      <ScrollView style={styles.scrollView} contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}>
        {/* Read-only Notice */}
        <View style={[styles.noticeCard, { backgroundColor: '#FFF3E0', borderColor: '#FF9800' }]}>
          <Ionicons name="information-circle-outline" size={20} color="#FF9800" />
          <Text style={[styles.noticeText, { color: '#E65100' }]}>This is a read-only view of the submitted resume</Text>
        </View>

        {/* Position Applied */}
        {positionApplied && (
          <View style={[styles.section, { backgroundColor: cardColor, borderColor }]}>
            <View style={styles.sectionHeader}>
              <Ionicons name="briefcase-outline" size={20} color={primaryColor} />
              <Text style={[styles.sectionTitle, { color: primaryColor }]}>Position Applied</Text>
            </View>
            <Text style={[styles.sectionContent, { color: textColor }]}>{positionApplied}</Text>
          </View>
        )}

        {/* Personal Info */}
        {personalInfo && (
          <View style={[styles.section, { backgroundColor: cardColor, borderColor }]}>
            <View style={styles.sectionHeader}>
              <Ionicons name="person-outline" size={20} color={primaryColor} />
              <Text style={[styles.sectionTitle, { color: primaryColor }]}>Personal Information</Text>
            </View>
            {personalInfo.name && <Text style={[styles.infoText, { color: textColor }]}><Text style={styles.infoLabel}>Name: </Text>{personalInfo.name}</Text>}
            {personalInfo.email && <Text style={[styles.infoText, { color: textColor }]}><Text style={styles.infoLabel}>Email: </Text>{personalInfo.email}</Text>}
            {personalInfo.phone && <Text style={[styles.infoText, { color: textColor }]}><Text style={styles.infoLabel}>Phone: </Text>{personalInfo.phone}</Text>}
            {personalInfo.location && <Text style={[styles.infoText, { color: textColor }]}><Text style={styles.infoLabel}>Location: </Text>{personalInfo.location}</Text>}
          </View>
        )}

        {/* Skills */}
        {skills && skills.length > 0 && (
          <View style={[styles.section, { backgroundColor: cardColor, borderColor }]}>
            <View style={styles.sectionHeader}>
              <Ionicons name="code-slash-outline" size={20} color={primaryColor} />
              <Text style={[styles.sectionTitle, { color: primaryColor }]}>Skills</Text>
            </View>
            <View style={styles.skillsContainer}>
              {skills.map((skill: string, i: number) => (
                <View key={i} style={[styles.skillTag, { backgroundColor: primaryColor + '20', borderColor: primaryColor }]}>
                  <Text style={[styles.skillTagText, { color: primaryColor }]}>{skill}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Bio */}
        {bio && (
          <View style={[styles.section, { backgroundColor: cardColor, borderColor }]}>
            <View style={styles.sectionHeader}>
              <Ionicons name="document-text-outline" size={20} color={primaryColor} />
              <Text style={[styles.sectionTitle, { color: primaryColor }]}>Bio</Text>
            </View>
            <Text style={[styles.sectionContent, { color: textColor }]}>{bio}</Text>
          </View>
        )}

        {/* Experience */}
        {experience && experience.length > 0 && (
          <View style={[styles.section, { backgroundColor: cardColor, borderColor }]}>
            <View style={styles.sectionHeader}>
              <Ionicons name="briefcase-outline" size={20} color={primaryColor} />
              <Text style={[styles.sectionTitle, { color: primaryColor }]}>Experience</Text>
            </View>
            {experience.map((exp: any, i: number) => (
              <View key={i} style={styles.listItem}>
                <Text style={[styles.itemTitle, { color: textColor }]}>{exp.title}</Text>
                <Text style={[styles.itemSubtitle, { color: mutedColor }]}>{exp.company} • {exp.startDate} - {exp.endDate || 'Present'}</Text>
                {exp.description && <Text style={[styles.itemDesc, { color: textColor }]}>{exp.description}</Text>}
              </View>
            ))}
          </View>
        )}

        {/* Education */}
        {education && education.length > 0 && (
          <View style={[styles.section, { backgroundColor: cardColor, borderColor }]}>
            <View style={styles.sectionHeader}>
              <Ionicons name="school-outline" size={20} color={primaryColor} />
              <Text style={[styles.sectionTitle, { color: primaryColor }]}>Education</Text>
            </View>
            {education.map((edu: any, i: number) => (
              <View key={i} style={styles.listItem}>
                <Text style={[styles.itemTitle, { color: textColor }]}>{edu.degree} {edu.field ? `in ${edu.field}` : ''}</Text>
                <Text style={[styles.itemSubtitle, { color: mutedColor }]}>{edu.school} • {edu.startDate} - {edu.endDate || 'Present'}</Text>
                {edu.gpa && <Text style={[styles.itemDesc, { color: textColor }]}>GPA: {edu.gpa}</Text>}
              </View>
            ))}
          </View>
        )}

        {/* Languages */}
        {languages && languages.length > 0 && (
          <View style={[styles.section, { backgroundColor: cardColor, borderColor }]}>
            <View style={styles.sectionHeader}>
              <Ionicons name="language-outline" size={20} color={primaryColor} />
              <Text style={[styles.sectionTitle, { color: primaryColor }]}>Languages</Text>
            </View>
            {languages.map((lang: any, i: number) => (
              <View key={i} style={styles.listItem}>
                <Text style={[styles.itemTitle, { color: textColor }]}>{lang.language}</Text>
                <Text style={[styles.itemSubtitle, { color: mutedColor }]}>{lang.proficiency}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Video */}
        {videoUri && (
          <View style={[styles.section, { backgroundColor: cardColor, borderColor }]}>
            <View style={styles.sectionHeader}>
              <Ionicons name="videocam-outline" size={20} color={primaryColor} />
              <Text style={[styles.sectionTitle, { color: primaryColor }]}>Video</Text>
            </View>
            <View style={styles.videoContainer}>
              <Video source={{ uri: videoUri }} style={styles.video} resizeMode={ResizeMode.CONTAIN} useNativeControls shouldPlay={false} />
            </View>
          </View>
        )}

        {/* File Info */}
        {fileName && (
          <View style={[styles.fileInfoContainer, { backgroundColor: cardColor, borderColor }]}>
            <Ionicons name="document-attach-outline" size={20} color={mutedColor} />
            <Text style={[styles.fileInfoText, { color: textColor }]}>{fileName}</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollView: { flex: 1 },
  scrollContent: { padding: 16 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  emptyText: { fontSize: 18, marginTop: 16, marginBottom: 24 },
  backButton: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 8 },
  backButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  noticeCard: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 8, borderWidth: 1, gap: 8, marginBottom: 16 },
  noticeText: { fontSize: 14, flex: 1 },
  section: { padding: 16, borderRadius: 12, marginBottom: 16, borderWidth: 1 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '700', flex: 1 },
  sectionContent: { fontSize: 15, lineHeight: 22 },
  infoText: { fontSize: 15, marginBottom: 8 },
  infoLabel: { fontWeight: '600' },
  skillsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  skillTag: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1 },
  skillTagText: { fontSize: 14, fontWeight: '500' },
  listItem: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#E5E5E5' },
  itemTitle: { fontSize: 15, fontWeight: '600' },
  itemSubtitle: { fontSize: 13, marginTop: 2 },
  itemDesc: { fontSize: 14, marginTop: 6, lineHeight: 20 },
  videoContainer: { borderRadius: 8, overflow: 'hidden' },
  video: { width: '100%', height: 200 },
  fileInfoContainer: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 8, borderWidth: 1, gap: 8, marginBottom: 16 },
  fileInfoText: { fontSize: 14, flex: 1 },
});

