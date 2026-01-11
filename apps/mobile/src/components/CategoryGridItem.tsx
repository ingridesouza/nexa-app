import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, shadow, spacing } from '../theme/tokens';

type CategoryGridItemProps = {
  label: string;
  iconName: keyof typeof MaterialIcons.glyphMap;
  color: string;
  isSelected?: boolean;
  isLoading?: boolean;
  onPress?: () => void;
};

export function CategoryGridItem({
  label,
  iconName,
  color,
  isSelected = false,
  isLoading = false,
  onPress,
}: CategoryGridItemProps) {
  if (isLoading) {
    return (
      <View style={styles.card}>
        <View style={styles.skeletonIcon} />
        <View style={styles.skeletonLine} />
      </View>
    );
  }

  return (
    <Pressable onPress={onPress} accessibilityRole="button">
      {({ pressed }) => (
        <View style={[styles.card, isSelected && styles.cardSelected, pressed && styles.cardPressed]}>
          <View style={[styles.iconWrapper, { backgroundColor: `${color}22` }]}>
            <MaterialIcons name={iconName} size={18} color={color} />
          </View>
          <Text style={styles.label} numberOfLines={2}>
            {label}
          </Text>
          {isSelected ? (
            <View style={styles.checkBadge}>
              <MaterialIcons name="check" size={12} color="#fff" />
            </View>
          ) : null}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 108,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.12)',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    shadowColor: shadow.card.shadowColor,
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
  cardSelected: {
    borderColor: colors.primary,
    shadowOpacity: 0.12,
  },
  cardPressed: {
    transform: [{ scale: 0.98 }],
  },
  iconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
  },
  checkBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skeletonIcon: {
    width: 40,
    height: 40,
    borderRadius: 16,
    backgroundColor: colors.border,
  },
  skeletonLine: {
    width: '70%',
    height: 10,
    borderRadius: 6,
    backgroundColor: colors.border,
  },
});
