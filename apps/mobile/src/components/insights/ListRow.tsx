import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { radius, spacing, withAlpha } from '../../theme/tokens';
import { CategoryIcon } from '../CategoryIcon';

type Props = {
  title: string;
  detail: string;
  value: string;
  valueColor?: string;
  /** Color of the square with the first letter. */
  color?: string;
  /** Draws the category's icon instead of a letter. */
  category?: string | null;
};

export function ListRow({ title, detail, value, valueColor, color, category }: Props) {
  const colors = useColors();
  return (
    <View style={styles.row}>
      {color ? (
        <View style={[styles.avatar, { backgroundColor: withAlpha(color, 0.16) }]}>
          <Text style={[styles.letter, { color }]}>
            {title.trim().charAt(0).toUpperCase() || '?'}
          </Text>
        </View>
      ) : (
        <CategoryIcon category={category} name={title} />
      )}
      <View style={styles.texts}>
        <Text numberOfLines={1} style={[styles.title, { color: colors.text }]}>
          {title}
        </Text>
        <Text numberOfLines={1} style={[styles.detail, { color: colors.muted }]}>
          {detail}
        </Text>
      </View>
      <Text style={[styles.value, { color: valueColor ?? colors.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 48,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    fontSize: 16,
    fontWeight: '700',
  },
  texts: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
  },
  detail: {
    fontSize: 12,
  },
  value: {
    fontSize: 15,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
});
