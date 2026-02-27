import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Modal,
} from 'react-native';
import { useThemeColor } from '@/components/Themed';

interface Filters {
  searchQuery: string;
  location: string;
  salary: string;
  jobType: '' | 'Onsite' | 'Hybrid' | 'Remote';
}

interface FilterBarProps {
  filters: Filters;
  onFiltersChange: (filters: Filters) => void;
}

// 工作类型：Onsite / Hybrid / Remote
const JOB_TYPES: ('Onsite' | 'Hybrid' | 'Remote')[] = ['Onsite', 'Hybrid', 'Remote'];

// 薪资范围
const SALARY_RANGES = ['0-50k', '50k-100k', '100k-150k', '150k+'];

// 加拿大主要城市
const LOCATIONS = [
  'Toronto',
  'Vancouver',
  'Montreal',
  'Calgary',
  'Ottawa',
  'Edmonton',
  'Winnipeg',
  'Quebec City',
  'Hamilton',
  'Kitchener',
];

const FilterBar: React.FC<FilterBarProps> = ({ filters, onFiltersChange }) => {
  const [showFilters, setShowFilters] = useState(false);

  // Theme colors
  const backgroundColor = useThemeColor({}, 'background');
  const cardColor = useThemeColor({}, 'card');
  const textColor = useThemeColor({}, 'text');
  const textSecondary = useThemeColor({}, 'textSecondary');
  const borderColor = useThemeColor({}, 'border');
  const inputBg = useThemeColor({}, 'inputBackground');
  const placeholderColor = useThemeColor({}, 'placeholder');
  const primaryColor = useThemeColor({}, 'primary');

  const handleSearchChange = (text: string) => {
    onFiltersChange({ ...filters, searchQuery: text });
  };

  const handleLocationChange = (location: string) => {
    onFiltersChange({
      ...filters,
      location: filters.location === location ? '' : location,
    });
  };

  const handleSalaryChange = (salary: string) => {
    onFiltersChange({
      ...filters,
      salary: filters.salary === salary ? '' : salary,
    });
  };

  const handleJobTypeChange = (jobType: 'Onsite' | 'Hybrid' | 'Remote') => {
    onFiltersChange({
      ...filters,
      jobType: filters.jobType === jobType ? '' : jobType,
    });
  };

  const handleClearFilters = () => {
    onFiltersChange({
      searchQuery: '',
      location: '',
      salary: '',
      jobType: '',
    });
  };

  const activeFiltersCount = [
    filters.searchQuery,
    filters.location,
    filters.salary,
    filters.jobType,
  ].filter(Boolean).length;

  return (
    <>
      <View style={[styles.container, { backgroundColor: cardColor, borderBottomColor: borderColor }]}>
        <View style={[styles.searchContainer, { backgroundColor: inputBg }]}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={[styles.searchInput, { color: textColor }]}
            placeholder="Search jobs..."
            value={filters.searchQuery}
            onChangeText={handleSearchChange}
            placeholderTextColor={placeholderColor}
          />
        </View>

        <TouchableOpacity
          style={[styles.filterButton, { backgroundColor: inputBg }]}
          onPress={() => setShowFilters(true)}
        >
          <Text style={styles.filterIcon}>⚙️</Text>
          {activeFiltersCount > 0 && (
            <View style={[styles.badge, { backgroundColor: primaryColor }]}>
              <Text style={styles.badgeText}>{activeFiltersCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <Modal
        visible={showFilters}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowFilters(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: cardColor }]}>
            <View style={[styles.modalHeader, { borderBottomColor: borderColor }]}>
              <Text style={[styles.modalTitle, { color: textColor }]}>Filters</Text>
              <TouchableOpacity onPress={() => setShowFilters(false)}>
                <Text style={[styles.closeButton, { color: textSecondary }]}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.filtersList} showsVerticalScrollIndicator={false}>
              {/* Job Type Filter */}
              <View style={styles.filterSection}>
                <Text style={[styles.filterSectionTitle, { color: textColor }]}>Job Type</Text>
                <View style={styles.filterOptions}>
                  {JOB_TYPES.map((type) => (
                    <TouchableOpacity
                      key={type}
                      style={[
                        styles.filterOption,
                        { borderColor },
                        filters.jobType === type && { backgroundColor: primaryColor, borderColor: primaryColor },
                      ]}
                      onPress={() => handleJobTypeChange(type)}
                    >
                      <Text
                        style={[
                          styles.filterOptionText,
                          { color: filters.jobType === type ? '#fff' : textColor },
                        ]}
                      >
                        {type}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Location Filter */}
              <View style={styles.filterSection}>
                <Text style={[styles.filterSectionTitle, { color: textColor }]}>Location</Text>
                <View style={styles.filterOptions}>
                  {LOCATIONS.map((location) => (
                    <TouchableOpacity
                      key={location}
                      style={[
                        styles.filterOption,
                        { borderColor },
                        filters.location === location && { backgroundColor: primaryColor, borderColor: primaryColor },
                      ]}
                      onPress={() => handleLocationChange(location)}
                    >
                      <Text
                        style={[
                          styles.filterOptionText,
                          { color: filters.location === location ? '#fff' : textColor },
                        ]}
                      >
                        {location}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Salary Filter */}
              <View style={styles.filterSection}>
                <Text style={[styles.filterSectionTitle, { color: textColor }]}>Salary Range</Text>
                <View style={styles.filterOptions}>
                  {SALARY_RANGES.map((range) => (
                    <TouchableOpacity
                      key={range}
                      style={[
                        styles.filterOption,
                        { borderColor },
                        filters.salary === range && { backgroundColor: primaryColor, borderColor: primaryColor },
                      ]}
                      onPress={() => handleSalaryChange(range)}
                    >
                      <Text
                        style={[
                          styles.filterOptionText,
                          { color: filters.salary === range ? '#fff' : textColor },
                        ]}
                      >
                        {range}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </ScrollView>

            <View style={[styles.modalFooter, { borderTopColor: borderColor }]}>
              <TouchableOpacity
                style={[styles.clearButton, { borderColor }]}
                onPress={handleClearFilters}
              >
                <Text style={[styles.clearButtonText, { color: textColor }]}>Clear All</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.applyButton, { backgroundColor: primaryColor }]}
                onPress={() => setShowFilters(false)}
              >
                <Text style={styles.applyButtonText}>Apply</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 8,
    borderBottomWidth: 1,
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    paddingHorizontal: 12,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 14,
  },
  filterButton: {
    position: 'relative',
    width: 40,
    height: 40,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterIcon: {
    fontSize: 18,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: '80%',
    paddingTop: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  closeButton: {
    fontSize: 24,
  },
  filtersList: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  filterSection: {
    marginBottom: 24,
  },
  filterSectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
  },
  filterOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterOption: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  filterOptionText: {
    fontSize: 13,
    fontWeight: '500',
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderTopWidth: 1,
  },
  clearButton: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  clearButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  applyButton: {
    flex: 1,
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  applyButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
});

export default FilterBar;
