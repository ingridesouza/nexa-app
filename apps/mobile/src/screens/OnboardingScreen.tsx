import React, { useMemo, useRef, useState } from 'react';
import { FlatList, NativeScrollEvent, NativeSyntheticEvent, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text } from '../components/Text';

import { Card } from '../components/Card';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { useColors } from '../contexts/ThemeContext';
import { radius, spacing } from '../theme/tokens';

type Slide = {
  key: string;
  title: string;
  subtitle: string;
  cta: string;
  accent: string;
};

const slides: Slide[] = [
  {
    key: 'clarity',
    title: 'Aqui seu dinheiro faz sentido.',
    subtitle: 'Sem julgamento. So clareza, no seu ritmo.',
    cta: 'Continuar',
    accent: '#0F766E',
  },
  {
    key: 'record',
    title: 'Registre em segundos.',
    subtitle: 'Entrada ou gasto. Voce ajusta depois, se quiser.',
    cta: 'Continuar',
    accent: '#14B8A6',
  },
  {
    key: 'decision',
    title: 'Decida com confianca.',
    subtitle: "Pergunte 'posso gastar?' e veja uma resposta simples.",
    cta: 'Comecar',
    accent: '#1E3A8A',
  },
];

type OnboardingScreenProps = {
  onFinish: () => void;
  onLogin: () => void;
};

export function OnboardingScreen({ onFinish, onLogin }: OnboardingScreenProps) {
  const colors = useColors();
  const { width } = useWindowDimensions();
  const listRef = useRef<FlatList<Slide>>(null);
  const [index, setIndex] = useState(0);

  const handleScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const nextIndex = Math.round(event.nativeEvent.contentOffset.x / width);
    setIndex(nextIndex);
  };

  const handleContinue = () => {
    if (index < slides.length - 1) {
      listRef.current?.scrollToIndex({ index: index + 1, animated: true });
      return;
    }
    onFinish();
  };

  const footerLabel = slides[index]?.cta ?? 'Continuar';
  const isLast = index === slides.length - 1;

  const renderItem = useMemo(
    () =>
      ({ item }: { item: Slide }) => (
        <View style={[styles.slide, { width }]}>
          <Card style={styles.glassCard}>
            <View style={[styles.illustration, { backgroundColor: colors.backgroundTop }]}>
              <View style={[styles.illustrationBase, { backgroundColor: item.accent }]} />
              <View style={[styles.illustrationRing, { borderColor: item.accent }]} />
              <View style={[styles.illustrationDot, { backgroundColor: colors.primaryDark }]} />
            </View>
            <Text style={[styles.title, { color: colors.text }]}>{item.title}</Text>
            <Text style={[styles.subtitle, { color: colors.muted }]}>{item.subtitle}</Text>
          </Card>
        </View>
      ),
    [width, colors],
  );

  return (
    <Screen contentStyle={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.brand, { color: colors.text }]}>Nexa</Text>
        <Text style={[styles.tagline, { color: colors.muted }]}>Clareza tranquila para o seu mes.</Text>
      </View>

      <FlatList
        ref={listRef}
        data={slides}
        keyExtractor={(item) => item.key}
        renderItem={renderItem}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScrollEnd}
        getItemLayout={(_, itemIndex) => ({
          length: width,
          offset: width * itemIndex,
          index: itemIndex,
        })}
      />

      <View style={styles.footer}>
        <View style={styles.dots}>
          {slides.map((slide, slideIndex) => (
            <View
              key={slide.key}
              style={[
                styles.dot,
                { backgroundColor: colors.border },
                slideIndex === index && [styles.dotActive, { backgroundColor: colors.primary }],
              ]}
            />
          ))}
        </View>

        <PrimaryButton label={footerLabel} onPress={handleContinue} />

        {isLast ? (
          <Pressable style={styles.secondary} onPress={onLogin}>
            <Text style={[styles.secondaryText, { color: colors.primary }]}>Ja tenho conta</Text>
          </Pressable>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 0,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    justifyContent: 'space-between',
  },
  header: {
    paddingHorizontal: spacing.lg,
    gap: spacing.xs,
  },
  brand: {
    fontSize: 22,
    fontWeight: '700',
  },
  tagline: {},
  slide: {
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
  },
  glassCard: {
    gap: spacing.md,
  },
  illustration: {
    height: 140,
    borderRadius: radius.xl,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  illustrationBase: {
    width: 86,
    height: 86,
    borderRadius: 43,
    opacity: 0.85,
  },
  illustrationRing: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 2,
    opacity: 0.5,
  },
  illustrationDot: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
    top: 24,
    right: 28,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 16,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dotActive: {
    width: 18,
  },
  secondary: {
    alignItems: 'center',
  },
  secondaryText: {
    fontWeight: '600',
  },
});
