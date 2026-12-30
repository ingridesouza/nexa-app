import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { spacing, withAlpha } from '../../theme/tokens';
import { PrimaryButton } from '../PrimaryButton';
import { Panel } from './Panel';

const PREVIEW: { icon: keyof typeof MaterialIcons.glyphMap; title: string; detail: string }[] = [
  {
    icon: 'donut-large',
    title: 'Para onde o dinheiro foi',
    detail: 'Gastos por categoria, comparados com o seu costume.',
  },
  {
    icon: 'autorenew',
    title: 'O que se repete todo mês',
    detail: 'Assinaturas e contas que voltam, com o total.',
  },
  {
    icon: 'bar-chart',
    title: 'Sua evolução',
    detail: 'Entradas e saídas dos últimos meses lado a lado.',
  },
];

/** Shown before the first statement: says what will appear and how to get it. */
export function FirstSteps({ onAttach }: { onAttach: () => void }) {
  const colors = useColors();
  return (
    <Panel title="Comece pelo seu extrato">
      {PREVIEW.map((item) => (
        <View key={item.title} style={styles.row}>
          <View style={[styles.icon, { backgroundColor: withAlpha(colors.primary, 0.1) }]}>
            <MaterialIcons name={item.icon} size={20} color={colors.primary} />
          </View>
          <View style={styles.texts}>
            <Text style={[styles.title, { color: colors.text }]}>{item.title}</Text>
            <Text style={[styles.detail, { color: colors.muted }]}>{item.detail}</Text>
          </View>
        </View>
      ))}
      <PrimaryButton label="Anexar extrato ou fatura" onPress={onAttach} />
    </Panel>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: {
    flex: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
  },
  detail: {
    fontSize: 13,
  },
});
