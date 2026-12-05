import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { PrimaryButton } from '../../components/PrimaryButton';
import { Screen } from '../../components/Screen';
import { useColors } from '../../contexts/ThemeContext';
import { spacing } from '../../theme/tokens';

type OnboardingWelcomeScreenProps = {
  onNext?: () => void;
};

export function OnboardingWelcomeScreen({ onNext }: OnboardingWelcomeScreenProps) {
  const colors = useColors();
  const backgroundGradient = ['#3713ec10', '#3713ec30', colors.backgroundBottom] as const;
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
    <Screen
      contentStyle={styles.screen}
      gradientColors={backgroundGradient}
      gradientLocations={[0, 0.45, 1]}
      gradientStart={{ x: 0.5, y: 0 }}
      gradientEnd={{ x: 0.5, y: 1 }}
    >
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
        <View style={styles.indicators}>
          <View style={[styles.indicatorActive, { backgroundColor: colors.primary }]} />
          <View style={[styles.indicatorInactive, { backgroundColor: colors.border }]} />
          <View style={[styles.indicatorInactive, { backgroundColor: colors.border }]} />
        </View>
        <PrimaryButton
          label="Próximo"
          onPress={() => onNext?.()}
          accessibilityLabel="Próximo"
          gradientColors={[colors.primary, colors.primary]}
          pressScale={0.98}
          containerStyle={[styles.buttonShadow, { shadowColor: colors.primaryDark }]}
          buttonStyle={styles.button}
          textStyle={styles.buttonText}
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
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: -0.4,
  },
  subtitle: {
    textAlign: 'center',
    lineHeight: 24,
  },
  footer: {
    gap: spacing.md,
  },
  indicators: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  indicatorActive: {
    width: 24,
    height: 8,
    borderRadius: 999,
  },
  indicatorInactive: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  buttonShadow: {
    width: '100%',
    borderRadius: 16,
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  button: {
    height: 60,
    width: '100%',
    borderRadius: 16,
    justifyContent: 'center',
    paddingVertical: 0,
  },
  buttonText: {
    fontSize: 17,
    fontWeight: '600',
  },
});
