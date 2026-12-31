import { Feather } from '@expo/vector-icons';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '../components/Text';
import { contentFrame, radius, shadow, spacing } from '../theme/tokens';
import { useColors } from './ThemeContext';

/** Material Design asks for 4 to 10 seconds before a notice leaves on its own. */
const DURATION_MS = 5000;

type Tone = 'success' | 'info';
type Notice = { id: number; message: string; tone: Tone };

const ToastContext = createContext<(message: string, tone?: Tone) => void>(() => undefined);

/** Shows a short confirmation at the top of the screen. */
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [notice, setNotice] = useState<Notice | null>(null);
  const counter = useRef(0);

  const show = useCallback((message: string, tone: Tone = 'success') => {
    counter.current += 1;
    setNotice({ id: counter.current, message, tone });
  }, []);
  // Stable, so a new render of the app does not restart the countdown.
  const dismiss = useCallback(() => setNotice(null), []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {notice ? (
        <Toast key={notice.id} notice={notice} onDone={dismiss} />
      ) : null}
    </ToastContext.Provider>
  );
}

function Toast({ notice, onDone }: { notice: Notice; onDone: () => void }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const shown = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const useNativeDriver = Platform.OS !== 'web';
    Animated.timing(shown, { toValue: 1, duration: 220, useNativeDriver }).start();
    const timer = setTimeout(() => {
      Animated.timing(shown, { toValue: 0, duration: 180, useNativeDriver }).start(onDone);
    }, DURATION_MS);
    return () => clearTimeout(timer);
  }, [onDone, shown]);

  const translateY = shown.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] });

  return (
    <View style={[styles.layer, { top: insets.top + spacing.sm }]}>
      <Animated.View style={[styles.frame, { opacity: shown, transform: [{ translateY }] }]}>
        <Pressable
          onPress={onDone}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          accessibilityHint="Toque para fechar"
          style={[
            styles.card,
            shadow.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Feather
            name={notice.tone === 'success' ? 'check-circle' : 'info'}
            size={20}
            color={notice.tone === 'success' ? colors.success : colors.accent}
          />
          <Text style={[styles.message, { color: colors.text }]}>{notice.message}</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    pointerEvents: 'box-none',
    zIndex: 100,
    elevation: 100,
  },
  frame: {
    ...contentFrame,
    pointerEvents: 'box-none',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + spacing.xs,
    borderRadius: radius.lg,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    minHeight: 52,
    paddingVertical: spacing.sm + spacing.xs,
  },
  message: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
});
