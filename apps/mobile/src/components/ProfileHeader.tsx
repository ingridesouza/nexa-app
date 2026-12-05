import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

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
        style={[
          styles.avatarWrap,
          {
            backgroundColor: `${colors.primary}20`,
            borderColor: `${colors.primary}35`,
          },
        ]}
        accessibilityLabel="Avatar do perfil"
      >
        {avatarUrl ? (
          <Image source={{ uri: avatarUrl }} style={styles.avatarImage} />
        ) : (
          <Text style={[styles.avatarInitials, { color: colors.primary }]}>{initials}</Text>
        )}
      </View>
      <View style={styles.titleBlock}>
        <Text style={[styles.subtitle, { color: colors.muted }]} numberOfLines={1} ellipsizeMode="tail">
          {subtitle}
        </Text>
        <Text style={[styles.name, { color: colors.text }]} numberOfLines={1} ellipsizeMode="tail">
          {name}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flexShrink: 1,
  },
  avatarWrap: {
    width: 70,
    height: 70,
    borderRadius: 35,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarInitials: {
    fontSize: 22,
    fontWeight: '700',
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xs,
  },
  subtitle: {
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  name: {
    fontSize: 20,
    fontWeight: '700',
  },
});
