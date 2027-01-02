import { Feather } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useColors } from '../contexts/ThemeContext';
import { radius, spacing } from '../theme/tokens';
import { monthTitle } from '../utils/month';
import { Text } from './Text';

type Props = {
  /** "2027-01-05" */
  value: string;
  onChange: (value: string) => void;
};

const two = (value: number) => String(value).padStart(2, '0');

/** A date chosen by touch: the month above, its days below. */
export function DayPicker({ value, onChange }: Props) {
  const colors = useColors();
  const [month, setMonth] = useState(value.slice(0, 7));
  const [year, number] = month.split('-').map(Number);
  const days = new Date(year, number, 0).getDate();
  const blanks = new Date(year, number - 1, 1).getDay();

  const move = (step: number) => {
    const next = new Date(year, number - 1 + step, 1);
    setMonth(`${next.getFullYear()}-${two(next.getMonth() + 1)}`);
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <Pressable
          onPress={() => move(-1)}
          accessibilityRole="button"
          accessibilityLabel="Mês anterior"
          style={styles.arrow}
        >
          <Feather name="chevron-left" size={20} color={colors.text} />
        </Pressable>
        <Text style={[styles.month, { color: colors.text }]}>{monthTitle(month)}</Text>
        <Pressable
          onPress={() => move(1)}
          accessibilityRole="button"
          accessibilityLabel="Próximo mês"
          style={styles.arrow}
        >
          <Feather name="chevron-right" size={20} color={colors.text} />
        </Pressable>
      </View>
      <View style={styles.grid}>
        {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((letter, index) => (
          <View key={`w${index}`} style={styles.cell}>
            <Text style={[styles.weekday, { color: colors.muted }]}>{letter}</Text>
          </View>
        ))}
        {Array.from({ length: blanks }, (_, index) => (
          <View key={`b${index}`} style={styles.cell} />
        ))}
        {Array.from({ length: days }, (_, index) => {
          const day = `${month}-${two(index + 1)}`;
          const chosen = day === value;
          return (
            <Pressable
              key={day}
              onPress={() => onChange(day)}
              accessibilityRole="button"
              accessibilityLabel={`Dia ${index + 1}`}
              accessibilityState={{ selected: chosen }}
              style={styles.cell}
            >
              <View style={[styles.day, chosen && { backgroundColor: colors.primary }]}>
                <Text style={[styles.number, { color: chosen ? '#FFFFFF' : colors.text }]}>
                  {index + 1}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.xs,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  arrow: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  month: {
    fontSize: 15,
    fontWeight: '600',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: `${100 / 7}%`,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  day: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekday: {
    fontSize: 12,
  },
  number: {
    fontSize: 14,
  },
});
