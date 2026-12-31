import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { useTheme } from '../contexts/ThemeContext';
import { gradients, withAlpha } from '../theme/tokens';

type Props = {
  /** Where the color sits inside its parent. */
  style?: StyleProp<ViewStyle>;
  /** Color it melts into at the bottom. Defaults to the card surface. */
  fadeTo?: string;
  /** Adds the fine diamond texture of the welcome screen. */
  pattern?: boolean;
};

const ROWS = 14;
const COLUMNS = 12;

/** The brand's soft wash of color, always behind the content. */
export function Aurora({ style, fadeTo, pattern }: Props) {
  const { colors, isDark } = useTheme();
  const end = fadeTo ?? colors.surface;

  return (
    <View pointerEvents="none" style={[styles.fill, style]}>
      <View style={[styles.fill, styles.color, isDark && styles.dim]}>
        <LinearGradient
          colors={gradients.aurora}
          start={{ x: 0, y: 0.1 }}
          end={{ x: 1, y: 0.35 }}
          style={styles.fill}
        />
        <LinearGradient
          colors={gradients.bloom}
          start={{ x: 0.75, y: 0 }}
          end={{ x: 0.3, y: 0.75 }}
          style={styles.fill}
        />
        {pattern ? (
          <View style={[styles.fill, styles.pattern]}>
            {Array.from({ length: ROWS * COLUMNS }, (_, index) => (
              <View key={index} style={styles.cell}>
                <View
                  style={[
                    styles.diamond,
                    { opacity: 0.55 * (1 - Math.floor(index / COLUMNS) / ROWS) },
                  ]}
                />
              </View>
            ))}
          </View>
        ) : null}
      </View>
      <LinearGradient
        colors={[withAlpha(end, 0), withAlpha(end, 0.55), end]}
        locations={[0.15, 0.62, 1]}
        style={styles.fill}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  // Stops just short of the fade: browsers repeat a gradient on the last pixel
  // row of a fractional height, which would show the color as a hard line.
  color: {
    bottom: 2,
  },
  dim: {
    opacity: 0.45,
  },
  pattern: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: `${100 / COLUMNS}%`,
    height: `${100 / ROWS}%`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  diamond: {
    width: 9,
    height: 9,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
    transform: [{ rotate: '45deg' }],
  },
});
