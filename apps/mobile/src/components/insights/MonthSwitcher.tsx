import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../Text';

import { useTheme } from '../../contexts/ThemeContext';
import { monthTitle, shortMonth } from '../../utils/month';

type Props = {
  month: string;
  /** Months with movements, newest first. */
  months: string[];
  onChange: (month: string) => void;
  color: string;
  /** A small pill, to sit in the corner of a card. */
  compact?: boolean;
};

/** "nov 2026" */
const shortTitle = (month: string) => `${shortMonth(month)} ${month.slice(0, 4)}`;

export function MonthSwitcher({ month, months, onChange, color, compact }: Props) {
  const { isDark } = useTheme();
  const older = months.find((item) => item < month);
  const newer = [...months].reverse().find((item) => item > month);

  const arrow = (target: string | undefined, icon: 'chevron-left' | 'chevron-right', label: string) => (
    <Pressable
      onPress={() => target && onChange(target)}
      disabled={!target}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !target }}
      style={[styles.arrow, compact && styles.smallArrow, !target && styles.disabled]}
      hitSlop={compact ? 8 : 0}
    >
      <MaterialIcons name={icon} size={24} color={color} />
    </Pressable>
  );

  return (
    <View style={[styles.row, compact && [styles.pill, isDark ? styles.pillDark : null]]}>
      {arrow(older, 'chevron-left', 'Mês anterior')}
      <Text style={[styles.title, compact && styles.smallTitle, { color }]}>
        {compact ? shortTitle(month) : monthTitle(month)}
      </Text>
      {arrow(newer, 'chevron-right', 'Próximo mês')}
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
    borderRadius: 999,
    paddingHorizontal: 4,
  },
  pillDark: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  smallArrow: {
    width: 28,
    height: 32,
  },
  smallTitle: {
    minWidth: 56,
    fontSize: 13,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrow: {
    width: 44,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.3,
  },
  title: {
    minWidth: 150,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
  },
});
