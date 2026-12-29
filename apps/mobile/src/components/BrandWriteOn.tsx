import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { useColors } from '../contexts/ThemeContext';
import { fontFamily } from '../theme/tokens';

type BrandWriteOnProps = {
  text?: string;
  fontSize?: number;
  color?: string;
  /** Keeps replaying the reveal - use this to turn it into a loading indicator. */
  loop?: boolean;
  onComplete?: () => void;
};

const LETTER_DELAY = 90;
const LETTER_DURATION = 220;
const HOLD_BEFORE_REPLAY = 650;
const FADE_OUT_DURATION = 180;

/**
 * Reveals `text` letter by letter, left to right, like it is being
 * handwritten in that moment, with a small "pen tip" travelling under it.
 * Reusable as a one-off brand intro or, with `loop`, as the app's loader.
 */
export function BrandWriteOn({
  text = 'Nexa',
  fontSize = 48,
  color,
  loop = false,
  onComplete,
}: BrandWriteOnProps) {
  const colors = useColors();
  const resolvedColor = color ?? colors.primary;
  const letters = text.split('');

  const letterAnimations = useRef(letters.map(() => new Animated.Value(0))).current;
  const penProgress = useRef(new Animated.Value(0)).current;
  const groupOpacity = useRef(new Animated.Value(1)).current;
  const [textWidth, setTextWidth] = useState(0);
  const isMounted = useRef(true);

  const totalRevealDuration = (letters.length - 1) * LETTER_DELAY + LETTER_DURATION;

  useEffect(() => {
    isMounted.current = true;

    const playOnce = (onDone?: () => void) => {
      letterAnimations.forEach((value) => value.setValue(0));
      penProgress.setValue(0);
      Animated.parallel([
        Animated.timing(penProgress, {
          toValue: 1,
          duration: totalRevealDuration,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.stagger(
          LETTER_DELAY,
          letterAnimations.map((value) =>
            Animated.timing(value, {
              toValue: 1,
              duration: LETTER_DURATION,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }),
          ),
        ),
      ]).start(({ finished }) => {
        if (finished) {
          onDone?.();
        }
      });
    };

    const playLoop = () => {
      playOnce(() => {
        if (!isMounted.current) {
          return;
        }
        setTimeout(() => {
          if (!isMounted.current) {
            return;
          }
          Animated.timing(groupOpacity, {
            toValue: 0,
            duration: FADE_OUT_DURATION,
            useNativeDriver: true,
          }).start(() => {
            if (!isMounted.current) {
              return;
            }
            groupOpacity.setValue(1);
            playLoop();
          });
        }, HOLD_BEFORE_REPLAY);
      });
    };

    if (loop) {
      playLoop();
    } else {
      playOnce(onComplete);
    }

    return () => {
      isMounted.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, loop]);

  return (
    <Animated.View
      style={{ opacity: groupOpacity }}
      accessible
      accessibilityLabel={text}
      accessibilityRole="text"
    >
      <View
        style={styles.row}
        onLayout={(event) => setTextWidth(event.nativeEvent.layout.width)}
        importantForAccessibility="no-hide-descendants"
      >
        {letters.map((char, index) => {
          const value = letterAnimations[index];
          const translateY = value.interpolate({ inputRange: [0, 1], outputRange: [10, 0] });
          const rotate = value.interpolate({ inputRange: [0, 1], outputRange: ['-8deg', '0deg'] });
          return (
            <Animated.Text
              key={`${char}-${index}`}
              style={[
                styles.letter,
                {
                  fontSize,
                  color: resolvedColor,
                  opacity: value,
                  transform: [{ translateY }, { rotate }],
                },
              ]}
            >
              {char === ' ' ? '\u00A0' : char}
            </Animated.Text>
          );
        })}
      </View>
      {textWidth > 0 ? (
        <Animated.View
          style={[
            styles.pen,
            {
              backgroundColor: resolvedColor,
              transform: [
                {
                  translateX: penProgress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, textWidth - 6],
                  }),
                },
              ],
            },
          ]}
        />
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
  letter: {
    fontFamily: fontFamily.brand,
  },
  pen: {
    marginTop: 2,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
