import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

interface RadioButtonGroupProps {
  options: string[];
  selectedValue: string;
  onValueChange: (value: string) => void;
  label?: string;
  required?: boolean;
}

export function RadioButtonGroup({
  options,
  selectedValue,
  onValueChange,
  label,
  required = false,
}: RadioButtonGroupProps) {
  return (
    <View style={styles.container}>
      {label && (
        <Text style={styles.label}>
          {label} {required && '*'}
        </Text>
      )}
      <View style={styles.buttonGroup}>
        {options.map((option) => {
          const isSelected = selectedValue === option;
          return (
            <TouchableOpacity
              key={option}
              style={[
                styles.button,
                isSelected && styles.buttonSelected,
              ]}
              onPress={() => onValueChange(option)}
              activeOpacity={0.7}
            >
              <View style={[
                styles.radio,
                isSelected && styles.radioSelected,
              ]}>
                {isSelected && <View style={styles.radioDot} />}
              </View>
              <Text style={[
                styles.buttonText,
                isSelected && styles.buttonTextSelected,
              ]}>
                {option}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  buttonGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#E5E5E5',
    borderRadius: 12,
    gap: 10,
    minWidth: 120,
  },
  buttonSelected: {
    backgroundColor: '#E3F2FD',
    borderColor: '#007AFF',
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#999',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: '#007AFF',
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#007AFF',
  },
  buttonText: {
    fontSize: 15,
    color: '#666',
    fontWeight: '500',
  },
  buttonTextSelected: {
    color: '#007AFF',
    fontWeight: '600',
  },
});

