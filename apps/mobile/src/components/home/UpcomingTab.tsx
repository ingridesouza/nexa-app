import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { radius, spacing, withAlpha } from '../../theme/tokens';
import type { Insights } from '../../types/insights';
import { billVisual } from '../../utils/billVisual';
import { nameColor } from '../../utils/categoryColor';
import { formatCurrencyBRL } from '../../utils/formatCurrencyBRL';
import { monthName } from '../../utils/month';
import { ListRow } from '../insights/ListRow';
import { NiloCard } from '../insights/NiloCard';
import { Panel } from '../insights/Panel';
import { EditMovementSheet } from '../EditMovementSheet';
import { Text } from '../Text';

type Props = {
  data: Insights;
  onAskNilo: (prompt: string) => void;
};

/** "em 5 dias", counting from today to that day of the month ahead. */
function daysUntil(month: string, day: number) {
  const [year, number] = month.split('-').map(Number);
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((new Date(year, number - 1, day).getTime() - start.getTime()) / 864e5);
  if (days < 0) {
    return '';
  }
  return days === 0 ? 'hoje' : `em ${days} ${days > 1 ? 'dias' : 'dia'}`;
}

/** What is already spoken for, so the next month does not come as a surprise. */
export function UpcomingTab({ data, onAskNilo }: Props) {
  const colors = useColors();
  const next = data.upcoming;
  const month = monthName(next.month);
  const income = Number(next.income ?? 0);
  const committed = Number(next.committed);
  const share = income > 0 ? Math.min(100, Math.round((committed / income) * 100)) : 0;
  const [editing, setEditing] = useState<Insights['upcoming']['planned'][number] | null>(null);
  const nothing =
    data.recurring.length === 0 && data.installments.length === 0 && next.planned.length === 0;

  return (
    <>
      <Panel title={`Previsão de ${month}`}>
        {next.income ? (
          <>
            <Text style={[styles.big, { color: colors.text }]}>
              {formatCurrencyBRL(next.free ?? 0)}
            </Text>
            <Text style={[styles.label, { color: colors.muted }]}>
              livres para o dia a dia, depois do que já está comprometido
            </Text>
            <View style={[styles.track, { backgroundColor: withAlpha(colors.success, 0.2) }]}>
              <View
                style={[styles.fill, { width: `${share}%`, backgroundColor: colors.primary }]}
              />
            </View>
            <View style={styles.line}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                Comprometido {formatCurrencyBRL(committed)}
              </Text>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {next.income_source === 'declared' ? 'Renda' : 'Média'}{' '}
                {formatCurrencyBRL(next.income)}
              </Text>
            </View>
          </>
        ) : (
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            Já comprometido: {formatCurrencyBRL(committed)}. Informe sua renda ao Nilo para saber
            quanto fica livre.
          </Text>
        )}
      </Panel>

      <NiloCard
        text={`Quer planejar ${month} comigo?`}
        onPress={() => onAskNilo(`Me ajude a planejar o mês de ${month}.`)}
      />

      {next.planned.length > 0 ? (
        <Panel bare title={`Já anotado para ${month}`}>
          {next.planned.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => setEditing(item)}
              accessibilityRole="button"
              accessibilityLabel={`Editar ${item.name}`}
            >
              <ListRow
                boxed
                title={item.name}
                detail={`${item.set_aside ? 'Para guardar · ' : ''}Dia ${Number(item.date.slice(8, 10))}`}
                value={formatCurrencyBRL(item.amount)}
                color={nameColor(item.name)}
              />
            </Pressable>
          ))}
          <Text style={[styles.label, { color: colors.muted }]}>Toque para editar ou excluir.</Text>
        </Panel>
      ) : null}
      {editing ? (
        <EditMovementSheet
          key={editing.id}
          movement={{
            id: editing.id,
            name: editing.name,
            amount: editing.amount,
            day: editing.date,
          }}
          onClose={() => setEditing(null)}
        />
      ) : null}

      {data.recurring.length > 0 ? (
        <Panel bare title="Contas que vêm aí">
          {[...data.recurring]
            .sort((a, b) => a.day - b.day)
            .map((item) => {
              const visual = billVisual(item.name);
              const when = daysUntil(next.month, item.day);
              return (
                <View key={item.name} style={[styles.bill, { backgroundColor: colors.surface }]}>
                  <View style={[styles.tile, { backgroundColor: withAlpha(visual.color, 0.12) }]}>
                    <Ionicons name={visual.icon} size={20} color={visual.color} />
                  </View>
                  <View style={styles.grow}>
                    <Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>
                      {item.name}
                    </Text>
                    <Text style={[styles.small, { color: colors.muted }]}>
                      Dia {item.day}
                      {when ? ` · ${when}` : ''}
                    </Text>
                  </View>
                  <Text style={[styles.name, { color: colors.text }]}>
                    {formatCurrencyBRL(item.amount)}
                  </Text>
                </View>
              );
            })}
        </Panel>
      ) : null}

      {data.installments.length > 0 ? (
        <Panel bare title="Parcelas em andamento">
          {data.installments.map((item) => (
            <ListRow
              boxed
              key={`${item.name}-${item.total}-${item.amount}`}
              title={item.name}
              detail={`${item.current} de ${item.total} · faltam ${formatCurrencyBRL(
                Number(item.amount) * (item.total - item.current),
              )}`}
              value={formatCurrencyBRL(item.amount)}
              color={nameColor(item.name)}
            />
          ))}
        </Panel>
      ) : null}

      {nothing ? (
        <Panel title="Parcelas e assinaturas">
          <Text style={[styles.label, { color: colors.muted }]}>
            Aparecem aqui quando houver faturas com parcelas ou cobranças repetidas em dois meses.
          </Text>
        </Panel>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  line: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  label: {
    fontSize: 13,
  },
  big: {
    fontSize: 32,
    fontWeight: '600',
    letterSpacing: -0.8,
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 14,
    borderRadius: 7,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 7,
  },
  bill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + spacing.xs,
    borderRadius: radius.lg,
    padding: spacing.sm + 2,
    paddingRight: spacing.md,
  },
  tile: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grow: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 15,
    fontWeight: '500',
  },
  small: {
    fontSize: 12,
  },
});
