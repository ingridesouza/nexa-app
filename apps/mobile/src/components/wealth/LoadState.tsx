import React from 'react';
import { ActivityIndicator, Pressable } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { Text } from '../Text';

type Props = { loading: boolean; failed: boolean; onRetry: () => void };

export function LoadState({ loading, failed, onRetry }: Props) {
  const colors = useColors();
  if (loading) {
    return <ActivityIndicator color={colors.primary} />;
  }
  if (!failed) {
    return null;
  }
  return (
    <Pressable onPress={onRetry} accessibilityRole="button">
      <Text style={{ color: colors.danger }}>
        Não foi possível carregar. Toque para tentar de novo.
      </Text>
    </Pressable>
  );
}
