import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useColors } from '../../contexts/ThemeContext';
import { spacing } from '../../theme/tokens';
import { Text } from '../Text';

const EACH_MS = 2200;

/** Says what is being done while the reply is not ready. */
export function Thinking({ steps }: { steps: string[] }) {
  const colors = useColors();
  const [index, setIndex] = useState(0);
  const key = steps.join('|');

  useEffect(() => {
    setIndex(0);
    // The last phrase stays: going round again would look like being stuck.
    const timer = setInterval(
      () => setIndex((current) => Math.min(current + 1, steps.length - 1)),
      EACH_MS,
    );
    return () => clearInterval(timer);
    // The list is new on every poll; only a change in it restarts the phrases.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return (
    <View style={styles.row} accessibilityLiveRegion="polite">
      <ActivityIndicator color={colors.primary} />
      <Text style={[styles.text, { color: colors.muted }]}>
        {steps[Math.min(index, steps.length - 1)]}...
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  text: {
    flexShrink: 1,
    fontSize: 14,
  },
});
