import { Feather } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { radius, spacing, withAlpha } from '../../theme/tokens';
import type { DecisionResponse } from '../../types/finance';
import { formatCurrencyBRL } from '../../utils/formatCurrencyBRL';
import { Card } from '../Card';
import { Text } from '../Text';

type Props = {
  result: DecisionResponse;
  amount: string;
};

/** The answer and what it is made of, arriving one thing after the other. */
export function Verdict({ result, amount }: Props) {
  const colors = useColors();
  const badge = useRef(new Animated.Value(0)).current;
  const text = useRef(new Animated.Value(0)).current;
  const bar = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    badge.setValue(0);
    text.setValue(0);
    bar.setValue(0);
    Animated.sequence([
      Animated.spring(badge, { toValue: 1, friction: 4, tension: 90, useNativeDriver: false }),
      Animated.timing(text, { toValue: 1, duration: 260, useNativeDriver: false }),
      Animated.timing(bar, {
        toValue: 1,
        duration: 700,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
    ]).start();
  }, [result, badge, text, bar]);

  const look = {
    fits: { icon: 'check', color: colors.success },
    tight: { icon: 'alert-triangle', color: colors.warning },
    no: { icon: 'x', color: colors.danger },
    unknown: { icon: 'help-circle', color: colors.muted },
  }[result.verdict] as { icon: keyof typeof Feather.glyphMap; color: string };

  const rising = {
    opacity: text,
    transform: [{ translateY: text.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
  };

  const basis = result.basis;
  const income = Number(basis?.income ?? 0);
  const parts = basis
    ? [
        { label: 'Já saiu', value: Number(basis.spent), color: colors.expense },
        { label: 'Ainda comprometido', value: Number(basis.to_come), color: colors.warning },
        { label: 'Esta compra', value: Number(amount), color: colors.primary },
        {
          label: Number(basis.after) < 0 ? 'Vai faltar' : 'Sobra depois',
          value: Math.abs(Number(basis.after)),
          color: Number(basis.after) < 0 ? colors.danger : colors.success,
        },
      ]
    : [];
  // Past the income, the bar is measured by everything that would go out.
  const whole = Math.max(
    income,
    parts.slice(0, 3).reduce((sum, part) => sum + part.value, 0),
    1,
  );
  const drawn = basis && Number(basis.after) < 0 ? parts.slice(0, 3) : parts;

  return (
    <Card style={styles.card}>
      <Animated.View
        style={[
          styles.badge,
          { backgroundColor: withAlpha(look.color, 0.16), transform: [{ scale: badge }] },
        ]}
      >
        <Feather name={look.icon} size={34} color={look.color} />
      </Animated.View>
      <Animated.View style={[styles.words, rising]} accessibilityLiveRegion="polite">
        <Text style={[styles.title, { color: colors.text }]}>{result.title}</Text>
        <Text style={[styles.message, { color: colors.muted }]}>{result.message}</Text>
      </Animated.View>

      {basis ? (
        <Animated.View style={[styles.math, rising]}>
          <Text style={[styles.heading, { color: colors.text }]}>A conta</Text>
          <View style={[styles.track, { backgroundColor: colors.borderLight }]}>
            {drawn
              .filter((part) => part.value > 0)
              .map((part) => (
                <Animated.View
                  key={part.label}
                  style={{
                    backgroundColor: part.color,
                    width: bar.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0%', `${(part.value / whole) * 100}%`],
                    }),
                  }}
                />
              ))}
          </View>
          <View style={styles.line}>
            <Text style={[styles.label, { color: colors.muted }]}>
              {basis.income_source === 'declared'
                ? 'Renda que você informou'
                : 'Média do que costuma entrar'}
            </Text>
            <Text style={[styles.value, { color: colors.text }]}>
              {formatCurrencyBRL(basis.income)}
            </Text>
          </View>
          {parts.map((part) => (
            <View key={part.label} style={styles.line}>
              <View style={[styles.dot, { backgroundColor: part.color }]} />
              <Text style={[styles.label, { color: colors.muted }]}>{part.label}</Text>
              <Text style={[styles.value, { color: colors.text }]}>
                {formatCurrencyBRL(part.value)}
              </Text>
            </View>
          ))}
          {Number(basis.after) > 0 ? (
            <Text style={[styles.foot, { color: colors.textSecondary }]}>
              {basis.days_left > 1
                ? `Dá ${formatCurrencyBRL(basis.per_day_after)} por dia nos ${basis.days_left} dias que faltam.`
                : 'Hoje é o último dia do mês.'}
            </Text>
          ) : null}
        </Animated.View>
      ) : null}

      {result.details ? (
        <Text style={[styles.foot, { color: colors.textSecondary }]}>
          Seu limite: {formatCurrencyBRL(result.details.limit)}. Com a compra, vai a{' '}
          {formatCurrencyBRL(result.details.after)}.
        </Text>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
    alignItems: 'stretch',
  },
  badge: {
    alignSelf: 'center',
    width: 72,
    height: 72,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  words: {
    gap: spacing.xs,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
  },
  message: {
    fontSize: 15,
    textAlign: 'center',
  },
  math: {
    gap: spacing.sm,
  },
  heading: {
    fontSize: 15,
    fontWeight: '600',
  },
  track: {
    flexDirection: 'row',
    gap: 2,
    height: 14,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: radius.full,
  },
  label: {
    flex: 1,
    fontSize: 14,
  },
  value: {
    fontSize: 14,
    fontWeight: '600',
  },
  foot: {
    fontSize: 13,
  },
});
