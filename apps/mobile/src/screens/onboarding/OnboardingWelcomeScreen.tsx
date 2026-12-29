import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { BrandMark } from '../../components/BrandMark';
import { PrimaryButton } from '../../components/PrimaryButton';
import { ProgressBar } from '../../components/ProgressBar';
import { Screen } from '../../components/Screen';
import { useColors } from '../../contexts/ThemeContext';
import { fontFamily, spacing } from '../../theme/tokens';

type OnboardingWelcomeScreenProps = {
  onNext?: () => void;
};

export function OnboardingWelcomeScreen({ onNext }: OnboardingWelcomeScreenProps) {
  const colors = useColors();
  const { width } = useWindowDimensions();
  const pulse = useRef(new Animated.Value(0)).current;

  const heroSize = Math.min(width * (width < 360 ? 0.72 : 0.78), 320);
  const ringSize = heroSize * 0.88;
  const haloSize = heroSize * 0.7;
  const glowSize = heroSize * 0.5;
  const iconSize = Math.round(heroSize * 0.32);

  const titleSize = width < 360 ? 28 : 32;
  const subtitleSize = width < 360 ? 16 : 17;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 900, useNativeDriver: true }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [pulse]);

  const pulseScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.8, 1.15],
  });
  const pulseOpacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.45, 0.95],
  });

  return (
    <Screen contentStyle={styles.screen}>
      <View style={styles.header}>
        <BrandMark />
        <ProgressBar progress={0.5} />
      </View>
      <View style={styles.main}>
        <LinearGradient
          colors={['#f5f0ff', '#ede6ff', '#fbf9ff']}
          start={{ x: 0.2, y: 0 }}
          end={{ x: 0.95, y: 1 }}
          style={[styles.hero, { width: heroSize, height: heroSize, borderRadius: heroSize / 2 }]}
        >
          <View
            style={[
              styles.heroRing,
              { width: ringSize, height: ringSize, borderRadius: ringSize / 2 },
            ]}
          />
          <View
            style={[
              styles.heroHalo,
              { width: haloSize, height: haloSize, borderRadius: haloSize / 2 },
            ]}
          />
          <View
            style={[
              styles.heroGlow,
              { width: glowSize, height: glowSize, borderRadius: glowSize / 2 },
            ]}
          />
          <MaterialIcons name="spa" size={iconSize} color="rgba(67,56,202,0.85)" />
          <View style={styles.heroDots}>
            <Animated.View
              style={[
                styles.heroDot,
                styles.heroDotPulse,
                { transform: [{ scale: pulseScale }], opacity: pulseOpacity },
              ]}
            />
            <View style={styles.heroDot} />
          </View>
        </LinearGradient>

        <View style={styles.textGroup}>
          <Text style={[styles.title, { fontSize: titleSize, color: colors.primary }]}>
            Aqui você entende para onde seu dinheiro vai.
          </Text>
          <Text style={[styles.subtitle, { fontSize: subtitleSize, color: colors.muted }]}>
            Sem julgamentos.{"\n"}No seu tempo.
          </Text>
        </View>
      </View>

      <View style={styles.footer}>
        <PrimaryButton
          label="Próximo"
          onPress={() => onNext?.()}
          accessibilityLabel="Próximo"
          pressScale={0.98}
          buttonStyle={styles.button}
          textStyle={[styles.buttonText, { fontFamily: fontFamily.bodySemibold }]}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
    justifyContent: 'space-between',
  },
  header: {
    gap: spacing.lg,
  },
  main: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  hero: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
  },
  heroRing: {
    position: 'absolute',
    borderWidth: 1.5,
    borderColor: 'rgba(67, 56, 202, 0.18)',
  },
  heroHalo: {
    position: 'absolute',
    top: '12%',
    left: '12%',
    backgroundColor: 'rgba(255, 255, 255, 0.75)',
  },
  heroGlow: {
    position: 'absolute',
    bottom: '12%',
    right: '18%',
    backgroundColor: 'rgba(67, 56, 202, 0.18)',
  },
  heroDots: {
    marginTop: spacing.sm,
    flexDirection: 'row',
    gap: spacing.xs,
  },
  heroDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(67, 56, 202, 0.35)',
  },
  heroDotPulse: {
    backgroundColor: 'rgba(67, 56, 202, 0.6)',
  },
  textGroup: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  title: {
    fontFamily: fontFamily.heading,
    textAlign: 'center',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontFamily: fontFamily.body,
    textAlign: 'center',
    lineHeight: 24,
  },
  footer: {
    gap: spacing.md,
  },
  button: {
    height: 56,
    width: '100%',
    justifyContent: 'center',
    paddingVertical: 0,
  },
  buttonText: {
    fontSize: 16,
  },
});
