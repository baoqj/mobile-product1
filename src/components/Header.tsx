import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { useThemeColor } from '@/components/Themed';

interface HeaderProps {
  title?: string;
  showLogo?: boolean;
}

const Header: React.FC<HeaderProps> = ({ 
  title = 'JobUmi', 
  showLogo = true 
}) => {
  // Theme colors
  const backgroundColor = useThemeColor({}, 'card');
  const textColor = useThemeColor({}, 'text');
  const borderColor = useThemeColor({}, 'border');

  return (
    <View style={[styles.container, { backgroundColor, borderBottomColor: borderColor }]}>
      <View style={styles.content}>
        {showLogo && (
          <View style={styles.logoContainer}>
            <Text style={styles.logoText}>🎯</Text>
          </View>
        )}
        <Text style={[styles.title, { color: textColor }]}>{title}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingTop: 50, // 为状态栏留出空间
    paddingBottom: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logoContainer: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoText: {
    fontSize: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});

export default Header;

