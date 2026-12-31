import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { radius, spacing, withAlpha } from '../../theme/tokens';
import { CategoryIcon } from '../CategoryIcon';
import { Text } from '../Text';

type Props = {
  title: string;
  detail: string;
  value: string;
  valueColor?: string;
  /** Second line under the value, such as the date. */
  note?: string;
  /** Color of the circle with the first letter. */
  color?: string;
  /** Draws the category's icon instead of a letter. */
  category?: string | null;
  /** The row is a card of its own. */
  boxed?: boolean;
};

export function ListRow({
  title,
  detail,
  value,
  valueColor,
  note,
  color,
  category,
  boxed,
}: Props) {
  const colors = useColors();
  return (
    <View style={[styles.row, boxed && [styles.boxed, { backgroundColor: colors.surface }]]}>
      {color ? (
        <View style={[styles.avatar, { backgroundColor: withAlpha(color, 0.12) }]}>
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
      <View style={styles.values}>
        <Text style={[styles.value, { color: valueColor ?? colors.text }]}>{value}</Text>
        {note ? <Text style={[styles.detail, { color: colors.muted }]}>{note}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + spacing.xs,
    minHeight: 48,
  },
  boxed: {
    borderRadius: radius.lg + 2,
    padding: spacing.sm + 2,
    paddingRight: spacing.md,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    fontSize: 16,
    fontWeight: '600',
  },
  texts: {
    flex: 1,
    gap: 2,
  },
  values: {
    alignItems: 'flex-end',
    gap: 2,
  },
  title: {
    fontSize: 15,
    fontWeight: '500',
  },
  detail: {
    fontSize: 12,
  },
  value: {
    fontSize: 15,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
});
