import { StyleSheet } from 'react-native';

import { contentFrame, spacing } from '../../theme/tokens';

/** Shared by the three savings pages. */
export const page = StyleSheet.create({
  screen: {
    ...contentFrame,
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
  },
  big: {
    fontSize: 38,
    fontWeight: '600',
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  total: {
    fontSize: 24,
    fontWeight: '600',
  },
  text: {
    fontSize: 14,
    lineHeight: 20,
  },
  small: {
    fontSize: 12,
  },
  name: {
    fontSize: 14,
    fontWeight: '500',
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  grow: {
    flex: 1,
  },
  between: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
