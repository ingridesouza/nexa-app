import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { monthTitle } from '../../utils/month';

type Props = {
  month: string;
  /** Months with movements, newest first. */
  months: string[];
  onChange: (month: string) => void;
  color: string;
};

export function MonthSwitcher({ month, months, onChange, color }: Props) {
  const older = months.find((item) => item < month);
  const newer = [...months].reverse().find((item) => item > month);

  const arrow = (target: string | undefined, icon: 'chevron-left' | 'chevron-right', label: string) => (
    <Pressable
      onPress={() => target && onChange(target)}
      disabled={!target}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !target }}
      style={[styles.arrow, !target && styles.disabled]}
    >
      <MaterialIcons name={icon} size={24} color={color} />
    </Pressable>
  );

  return (
    <View style={styles.row}>
      {arrow(older, 'chevron-left', 'Mês anterior')}
      <Text style={[styles.title, { color }]}>{monthTitle(month)}</Text>
      {arrow(newer, 'chevron-right', 'Próximo mês')}
    </View>
  );
}

const styles = StyleSheet.create({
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
