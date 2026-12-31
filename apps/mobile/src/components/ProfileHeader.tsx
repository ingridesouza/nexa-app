import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Text } from './Text';

import { useColors } from '../contexts/ThemeContext';
import { spacing } from '../theme/tokens';

type ProfileHeaderProps = {
  name: string;
  subtitle?: string;
  avatarUrl?: string | null;
  fallbackText?: string;
};

const getInitials = (value: string) => {
  const trimmed = value.trim();
  if (!trimmed) {
    return '?';
  }
  const parts = trimmed.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return trimmed.slice(0, 2).toUpperCase();
};

export function ProfileHeader({ name, subtitle = 'Seu perfil', avatarUrl, fallbackText }: ProfileHeaderProps) {
  const colors = useColors();
  const initials = getInitials(name || fallbackText || '');

  return (
    <View style={styles.container}>
      <View
        style={[styles.avatarWrap, { backgroundColor: colors.primary, borderColor: colors.surface }]}
        accessibilityLabel="Avatar do perfil"
      >
        {avatarUrl ? (
          <Image source={{ uri: avatarUrl }} style={styles.avatarImage} />
        ) : (
          <Text style={[styles.avatarInitials, { color: '#FFFFFF' }]}>{initials}</Text>
        )}
      </View>
      <View style={styles.titleBlock}>
        <Text style={[styles.name, { color: colors.text }]} numberOfLines={1} ellipsizeMode="tail">
          {name}
        </Text>
        <Text style={[styles.subtitle, { color: colors.muted }]} numberOfLines={1} ellipsizeMode="tail">
          {subtitle}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  avatarWrap: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 4,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarInitials: {
    fontSize: 30,
    fontWeight: '500',
  },
  titleBlock: {
    alignItems: 'center',
    gap: 2,
    maxWidth: '100%',
  },
  subtitle: {
    fontSize: 13,
  },
  name: {
    fontSize: 26,
    fontWeight: '500',
    letterSpacing: -0.6,
  },
});
