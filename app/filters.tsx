import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  TextInput,
  Switch,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useJobFilterStore } from '@/src/store/job-filter-store';
import type {
  JobType,
  ContractType,
  WorkLocationType,
  SalaryPeriod,
} from '@/src/types/job-filters';
import { useThemeColor } from '@/components/Themed';

const JOB_TYPE_OPTIONS: { label: string; value: JobType }[] = [
  { label: 'Full-time', value: 'full_time' },
  { label: 'Part-time', value: 'part_time' },
  { label: 'Consultant', value: 'consultant' },
  { label: 'On-call', value: 'on_call' },
  { label: 'Seasonal', value: 'seasonal' },
  { label: 'Freelance', value: 'freelance' },
  { label: 'Internship', value: 'internship' },
  { label: 'Self-employed', value: 'self_employed' },
];

const CONTRACT_TYPE_OPTIONS: { label: string; value: ContractType }[] = [
  { label: 'Permanent', value: 'permanent' },
  { label: 'Contract', value: 'contract' },
];

const WORK_LOCATION_TYPE_OPTIONS: { label: string; value: WorkLocationType }[] = [
  { label: 'Hybrid', value: 'hybrid' },
  { label: 'Remote', value: 'remote' },
  { label: 'On-site', value: 'on_site' },
];

const SALARY_PERIOD_OPTIONS: { label: string; value: SalaryPeriod }[] = [
  { label: 'Year', value: 'year' },
  { label: 'Month', value: 'month' },
  { label: 'Week', value: 'week' },
  { label: 'Hour', value: 'hour' },
];

const LANGUAGE_OPTIONS = ['English', 'French', 'Spanish'];

const PREFERENCE_OPTIONS = ['Parking', '50 km radius', 'Near a metro station'];

export default function JobFiltersScreen() {
  const router = useRouter();
  const { filters, setFilters, resetFilters } = useJobFilterStore();

  // Theme colors
  const backgroundColor = useThemeColor({}, 'background');
  const cardColor = useThemeColor({}, 'card');
  const textColor = useThemeColor({}, 'text');
  const textSecondary = useThemeColor({}, 'textSecondary');
  const borderColor = useThemeColor({}, 'border');
  const primaryColor = useThemeColor({}, 'primary');

  const [languageInput, setLanguageInput] = React.useState('');
  const [preferenceInput, setPreferenceInput] = React.useState('');

  const toggleJobType = (type: JobType) => {
    const next = filters.jobTypes.includes(type)
      ? filters.jobTypes.filter((t) => t !== type)
      : [...filters.jobTypes, type];
    setFilters({ ...filters, jobTypes: next });
  };

  const toggleContractType = (type: ContractType) => {
    const exists = filters.contractTypes.includes(type);
    const next = exists
      ? filters.contractTypes.filter((t) => t !== type)
      : [...filters.contractTypes, type];
    setFilters({ ...filters, contractTypes: next });
  };

  const toggleWorkLocationType = (type: WorkLocationType) => {
    const exists = filters.workLocationTypes.includes(type);
    const next = exists
      ? filters.workLocationTypes.filter((t) => t !== type)
      : [...filters.workLocationTypes, type];
    setFilters({ ...filters, workLocationTypes: next });
  };

  const handleSalaryChange = (text: string) => {
    const numeric = text.replace(/[^0-9]/g, '');
    setFilters({
      ...filters,
      salaryAmount: numeric ? Number(numeric) : undefined,
    });
  };

  const toggleLanguage = (label: string) => {
    const exists = filters.languages.includes(label);
    const next = exists
      ? filters.languages.filter((l) => l !== label)
      : [...filters.languages, label];
    setFilters({ ...filters, languages: next });
  };

  const handleAddLanguage = () => {
    const value = languageInput.trim();
    if (!value) return;
    if (!filters.languages.includes(value)) {
      setFilters({ ...filters, languages: [...filters.languages, value] });
    }
    setLanguageInput('');
  };

  const togglePreference = (label: string) => {
    const exists = filters.otherPreferences.includes(label);
    const next = exists
      ? filters.otherPreferences.filter((p) => p !== label)
      : [...filters.otherPreferences, label];
    setFilters({ ...filters, otherPreferences: next });
  };

  const handleAddPreference = () => {
    const value = preferenceInput.trim();
    if (!value) return;
    if (!filters.otherPreferences.includes(value)) {
      setFilters({
        ...filters,
        otherPreferences: [...filters.otherPreferences, value],
      });
    }
    setPreferenceInput('');
  };

  const handleClose = () => {
    router.back();
  };

  const handleApply = () => {
    handleClose();
  };

  const handleReset = () => {
    resetFilters();
    setLanguageInput('');
    setPreferenceInput('');
  };


  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]}>
      <View
        style={[
          styles.header,
          { backgroundColor: cardColor, borderBottomColor: borderColor },
        ]}
      >
        <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
          <Text style={[styles.closeText, { color: textColor }]}>✕</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: textColor }]}>Filters</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { backgroundColor }]}
      >
        {/* Type of position */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: textColor }]}>Type of position</Text>
          <Text style={[styles.subLabel, { color: textSecondary }]}>Position type</Text>
          <View style={styles.pillGrid}>
            {JOB_TYPE_OPTIONS.map((option) => {
              const selected = filters.jobTypes.includes(option.value);
              return (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.pill,
                    { borderColor },
                    selected && { backgroundColor: primaryColor, borderColor: primaryColor },
                  ]}
                  onPress={() => toggleJobType(option.value)}
                >
                  <Text
                    style={[
                      styles.pillText,
                      { color: selected ? '#fff' : textColor },
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Contract type */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: textColor }]}>Contract type</Text>
          <Text style={[styles.subLabel, { color: textSecondary }]}>Contract type</Text>
          <View style={styles.pillGrid}>
            {CONTRACT_TYPE_OPTIONS.map((option) => {
              const selected = filters.contractTypes.includes(option.value);
              return (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.pill,
                    { borderColor },
                    selected && { backgroundColor: primaryColor, borderColor: primaryColor },
                  ]}
                  onPress={() => toggleContractType(option.value)}
                >
                  <Text
                    style={[
                      styles.pillText,
                      { color: selected ? '#fff' : textColor },
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Work location type */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: textColor }]}>Work location type</Text>
          <Text style={[styles.subLabel, { color: textSecondary }]}>Work location type</Text>
          <View style={styles.pillGrid}>
            {WORK_LOCATION_TYPE_OPTIONS.map((option) => {
              const selected = filters.workLocationTypes.includes(option.value);
              return (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.pill,
                    { borderColor },
                    selected && { backgroundColor: primaryColor, borderColor: primaryColor },
                  ]}
                  onPress={() => toggleWorkLocationType(option.value)}
                >
                  <Text
                    style={[
                      styles.pillText,
                      { color: selected ? '#fff' : textColor },
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Salary */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: textColor }]}>Salary</Text>
          <View style={styles.salaryRow}>
            <View style={{ flex: 1, marginRight: 12 }}>
              <Text style={[styles.subLabel, { color: textSecondary }]}>Amount</Text>
              <View style={[styles.amountInputWrapper, { borderColor }]}>
                <Text style={[styles.amountCurrency, { color: textSecondary }]}>$</Text>
                <TextInput
                  style={[styles.amountInput, { color: textColor }]}
                  value={
                    typeof filters.salaryAmount === 'number'
                      ? String(filters.salaryAmount)
                      : ''
                  }
                  onChangeText={handleSalaryChange}
                  keyboardType="numeric"
                  placeholder="0000"
                  placeholderTextColor={textSecondary}
                />
              </View>
            </View>
            <View style={styles.salaryPeriodColumn}>
              <Text style={[styles.subLabel, { color: textSecondary }]}>Salary period</Text>
              <View style={styles.pillRow}>
                {SALARY_PERIOD_OPTIONS.map((option) => {
                  const selected = filters.salaryPeriod === option.value;
                  return (
                    <TouchableOpacity
                      key={option.value}
                      style={[
                        styles.pill,
                        styles.smallPill,
                        { borderColor },
                        selected && { backgroundColor: primaryColor, borderColor: primaryColor },
                      ]}
                      onPress={() =>
                        setFilters({ ...filters, salaryPeriod: option.value })
                      }
                    >
                      <Text
                        style={[
                          styles.pillText,
                          { color: selected ? '#fff' : textColor },
                        ]}
                      >
                        {option.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </View>
        </View>

        {/* Languages */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: textColor }]}>Languages</Text>
          <View style={styles.pillGrid}>
            {LANGUAGE_OPTIONS.map((label) => {
              const selected = filters.languages.includes(label);
              return (
                <TouchableOpacity
                  key={label}
                  style={[
                    styles.pill,
                    { borderColor },
                    selected && { backgroundColor: primaryColor, borderColor: primaryColor },
                  ]}
                  onPress={() => toggleLanguage(label)}
                >
                  <Text
                    style={[
                      styles.pillText,
                      { color: selected ? '#fff' : textColor },
                    ]}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
            {filters.languages
              .filter((label) => !LANGUAGE_OPTIONS.includes(label))
              .map((label) => (
                <TouchableOpacity
                  key={label}
                  style={[styles.pill, styles.customPill, { borderColor }]}
                  onPress={() => toggleLanguage(label)}
                >
                  <Text style={[styles.pillText, { color: textColor }]}>
                    {label}
                  </Text>
                </TouchableOpacity>
              ))}
          </View>
          <View style={styles.addRow}>
            <TextInput
              style={[styles.addInput, { borderColor, color: textColor, backgroundColor: cardColor }]}
              value={languageInput}
              onChangeText={setLanguageInput}
              placeholder="+ Add a language"
              placeholderTextColor={textSecondary}
              returnKeyType="done"
              onSubmitEditing={handleAddLanguage}
            />
            <TouchableOpacity
              style={[styles.addButton, { backgroundColor: primaryColor }]}
              onPress={handleAddLanguage}
            >
              <Text style={styles.addButtonText}>Add</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Other preferences */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: textColor }]}>Other preferences</Text>
          <View style={styles.pillGrid}>
            {PREFERENCE_OPTIONS.map((label) => {
              const selected = filters.otherPreferences.includes(label);
              return (
                <TouchableOpacity
                  key={label}
                  style={[
                    styles.pill,
                    { borderColor },
                    selected && { backgroundColor: primaryColor, borderColor: primaryColor },
                  ]}
                  onPress={() => togglePreference(label)}
                >
                  <Text
                    style={[
                      styles.pillText,
                      { color: selected ? '#fff' : textColor },
                    ]}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
            {filters.otherPreferences
              .filter((label) => !PREFERENCE_OPTIONS.includes(label))
              .map((label) => (
                <TouchableOpacity
                  key={label}
                  style={[styles.pill, styles.customPill, { borderColor }]}
                  onPress={() => togglePreference(label)}
                >
                  <Text style={[styles.pillText, { color: textColor }]}>
                    {label}
                  </Text>
                </TouchableOpacity>
              ))}
          </View>
          <View style={styles.addRow}>
            <TextInput
              style={[styles.addInput, { borderColor, color: textColor, backgroundColor: cardColor }]}
              value={preferenceInput}
              onChangeText={setPreferenceInput}
              placeholder="Add a preference"
              placeholderTextColor={textSecondary}
              returnKeyType="done"
              onSubmitEditing={handleAddPreference}
            />
            <TouchableOpacity
              style={[styles.addButton, { backgroundColor: primaryColor }]}
              onPress={handleAddPreference}
            >
              <Text style={styles.addButtonText}>Add</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Daily notification */}
        <View style={[styles.section, styles.notificationSection, { borderTopColor: borderColor }]}>
          <View style={styles.notificationRow}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={[styles.sectionLabel, { color: textColor }]}>Daily notification</Text>
              <Text style={[styles.subLabel, { color: textSecondary }]}>
                Receive a daily notification based on your search criteria
              </Text>
            </View>
            <Switch
              value={filters.dailyNotification}
              onValueChange={(value) =>
                setFilters({ ...filters, dailyNotification: value })
              }
            />
          </View>
        </View>
      </ScrollView>

          <View
            style={[
              styles.footer,
              { backgroundColor: cardColor, borderTopColor: borderColor },
            ]}
          >
            <TouchableOpacity style={styles.resetButton} onPress={handleReset}>
              <Text style={[styles.resetText, { color: textSecondary }]}>Reset filters</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.applyButton, { backgroundColor: primaryColor }]}
              onPress={handleApply}
            >
              <Text style={styles.applyText}>Save filters</Text>
            </TouchableOpacity>
          </View>
    </SafeAreaView>
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    fontSize: 20,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  content: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  section: {
    marginBottom: 24,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 6,
  },
  subLabel: {
    fontSize: 12,
    marginBottom: 8,
  },
  pillGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
    marginHorizontal: 4,
    marginVertical: 4,
  },
  pillText: {
    fontSize: 12,
  },
  salaryRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  amountInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  amountCurrency: {
    fontSize: 14,
    marginRight: 4,
  },
  amountInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  salaryPeriodColumn: {
    width: 120,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  smallPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginVertical: 2,
  },
  customPill: {
    borderStyle: 'dashed',
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  addInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 6,
    fontSize: 13,
  },
  addButton: {
    marginLeft: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
  },
  addButtonText: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '500',
  },
  notificationSection: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
  },
  notificationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  resetButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  resetText: {
    fontSize: 14,
  },
  applyButton: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 20,
  },
  applyText: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '600',
  },
});


