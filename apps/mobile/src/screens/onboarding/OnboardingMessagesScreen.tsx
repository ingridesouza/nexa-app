import { MaterialIcons } from '@expo/vector-icons';
import React, { useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../../components/Text';

import { Aurora } from '../../components/Aurora';
import { BrandMark } from '../../components/BrandMark';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ProgressBar } from '../../components/ProgressBar';
import { Screen } from '../../components/Screen';
import { useColors } from '../../contexts/ThemeContext';
import { fontFamily, radius, spacing } from '../../theme/tokens';

type Message = {
  key: string;
  title: string;
  subtitle: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  from: 'left' | 'right';
};

const MESSAGES: Message[] = [
  {
    key: 'record',
    title: 'Registre sem esforço.',
    subtitle: 'Entradas e gastos em segundos, com a flexibilidade que o seu ritmo precisa.',
    icon: 'bolt',
    from: 'left',
  },
  {
    key: 'ready',
    title: 'Tudo pronto para começar?',
    subtitle: 'Ajuste suas metas e acompanhe o que importa, com clareza e tranquilidade.',
    icon: 'check-circle',
    from: 'right',
  },
];

function useRevealAnimation(from: 'left' | 'right') {
  const progress = useRef(new Animated.Value(0)).current;

  const reveal = (onDone?: () => void) => {
    Animated.timing(progress, {
      toValue: 1,
      duration: 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(onDone);
  };

  const offset = from === 'left' ? -28 : 28;
  const translateX = progress.interpolate({ inputRange: [0, 1], outputRange: [offset, 0] });

  return {
    containerStyle: { opacity: progress, transform: [{ translateX }] },
    reveal,
  };
}

function MessageRow({ message, animation }: { message: Message; animation: ReturnType<typeof useRevealAnimation> }) {
  const colors = useColors();
  return (
    <Animated.View style={[styles.row, { backgroundColor: colors.surface }, animation.containerStyle]}>
      <View style={[styles.iconChip, { backgroundColor: colors.primary }]}>
        <MaterialIcons name={message.icon} size={22} color="#fff" />
      </View>
      <View style={styles.textGroup}>
        <Text style={[styles.title, { color: colors.text }]}>{message.title}</Text>
        <Text style={[styles.subtitle, { color: colors.muted }]}>{message.subtitle}</Text>
      </View>
    </Animated.View>
  );
}

type OnboardingMessagesScreenProps = { onFinish: () => void };

export function OnboardingMessagesScreen({ onFinish }: OnboardingMessagesScreenProps) {
  const colors = useColors();
  const [revealedCount, setRevealedCount] = useState(1);
  const [isAnimating, setIsAnimating] = useState(false);

  const firstAnimation = useRevealAnimation(MESSAGES[0].from);
  const secondAnimation = useRevealAnimation(MESSAGES[1].from);
  const animations = [firstAnimation, secondAnimation];

  const hasRevealedFirst = useRef(false);
  if (!hasRevealedFirst.current) {
    hasRevealedFirst.current = true;
    firstAnimation.reveal();
  }

  const isLastMessage = revealedCount === MESSAGES.length;
  const progress = 0.5 + (revealedCount / MESSAGES.length) * 0.5;

  const handleContinue = () => {
    if (isAnimating) return;
    if (isLastMessage) {
      onFinish();
      return;
    }
    const nextIndex = revealedCount;
    setIsAnimating(true);
    setRevealedCount(nextIndex + 1);
    animations[nextIndex].reveal(() => setIsAnimating(false));
  };

  return (
    <Screen
      contentStyle={styles.screen}
      backdrop={<Aurora style={styles.backdrop} fadeTo={colors.backgroundBottom} />}
    >
      <View style={styles.header}>
        <BrandMark />
        <ProgressBar progress={progress} />
      </View>

      <Pressable style={styles.content} onPress={handleContinue} accessibilityRole="button">
        {MESSAGES.slice(0, revealedCount).map((message, index) => (
          <MessageRow key={message.key} message={message} animation={animations[index]} />
        ))}
      </Pressable>

      <View style={styles.footer}>
        <PrimaryButton
          label={isLastMessage ? 'Começar' : 'Continuar'}
          onPress={handleContinue}
          accessibilityLabel={isLastMessage ? 'Começar' : 'Continuar'}
          buttonStyle={styles.button}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    bottom: '55%',
  },
  screen: {
    justifyContent: 'space-between',
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
  },
  header: {
    gap: spacing.lg,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.xl,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    borderRadius: 24,
    padding: spacing.md,
  },
  iconChip: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textGroup: {
    flex: 1,
    gap: spacing.xs,
  },
  title: {
    fontFamily: fontFamily.heading,
    fontSize: 20,
    textAlign: 'left',
  },
  subtitle: {
    fontFamily: fontFamily.body,
    fontSize: 15,
    lineHeight: 21,
    textAlign: 'left',
  },
  footer: {
    gap: spacing.md,
  },
  button: {
    height: 56,
    justifyContent: 'center',
    paddingVertical: 0,
  },
});
