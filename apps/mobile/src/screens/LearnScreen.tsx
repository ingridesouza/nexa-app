import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card } from '../components/Card';
import { Screen } from '../components/Screen';
import { EducationRepository, type EducationTrack } from '../features/education/EducationRepository';
import type { AppStackParamList } from '../navigation/AppStack';
import { colors, radius, shadow, spacing } from '../theme/tokens';

const tipOfDay =
  'Um passo por vez já é caminho. O importante é começar de um jeito leve.';

const accentMap: Record<EducationTrack['accent'], { primary: string; light: string }> = {
  primary: { primary: '#4338ca', light: '#e0e7ff' },
  income: { primary: '#14b8a6', light: '#ccfbf1' },
  expense: { primary: '#7c3aed', light: '#ede9fe' },
  blue: { primary: '#2563eb', light: '#dbeafe' },
  indigo: { primary: '#6366f1', light: '#e0e7ff' },
};

export function LearnScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();

  const tracksQuery = useQuery({
    queryKey: ['education-tracks'],
    queryFn: EducationRepository.getTracks,
  });

  const tracks = tracksQuery.data ?? [];
  const showSkeletons = tracksQuery.isLoading && tracks.length === 0;

  return (
    <Screen scroll contentStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Entender melhor</Text>
        <Text style={styles.headline}>Dicas para sua calma financeira</Text>
        <Text style={styles.description}>
          Como você está se sentindo hoje? Escolha um caminho para começar a organizar seus
          sentimentos e números.
        </Text>
      </View>

      <View style={styles.cards}>
        {showSkeletons
          ? Array.from({ length: 3 }).map((_, index) => (
              <View key={`skeleton-${index}`} style={styles.skeletonCard}>
                <View style={styles.skeletonIcon} />
                <View style={styles.skeletonText} />
                <View style={styles.skeletonTextShort} />
              </View>
            ))
          : tracks.map((track) => {
          const accent = accentMap[track.accent] ?? accentMap.primary;
          return (
            <Pressable
              key={track.id}
              onPress={() => navigation.navigate('EducationTopics', { trackId: track.id })}
              accessibilityRole="button"
            >
              {({ pressed }) => (
                <Card style={[styles.trackCard, pressed && styles.trackCardPressed]}>
                  <View style={styles.trackLeft}>
                    <View style={[styles.trackIcon, { backgroundColor: accent.light }]}>
                      <MaterialIcons name={track.icon as any} size={18} color={accent.primary} />
                    </View>
                    <View style={styles.trackText}>
                      <Text style={styles.trackTitle}>{track.title}</Text>
                      <Text style={styles.trackSubtitle}>{track.subtitle}</Text>
                      <Pressable
                        onPress={() => navigation.navigate('EducationTopics', { trackId: track.id })}
                        accessibilityRole="button"
                        style={({ pressed: pillPressed }) => [
                          styles.explorePill,
                          pillPressed && styles.explorePillPressed,
                        ]}
                      >
                        <Text style={styles.exploreText}>Explorar</Text>
                      </Pressable>
                    </View>
                  </View>
                  <LinearGradient
                    colors={[accent.light, '#ffffff']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.thumbnail}
                  >
                    <MaterialIcons name="auto-awesome" size={18} color={accent.primary} />
                  </LinearGradient>
                </Card>
              )}
            </Pressable>
          );
        })}
      </View>

      <View style={styles.tipCard}>
        <Text style={styles.tipLabel}>Dica de hoje</Text>
        <Text style={styles.tipText}>{tipOfDay}</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
  },
  header: {
    gap: spacing.xs,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  headline: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
  },
  description: {
    color: 'rgba(100, 116, 139, 0.75)',
    fontSize: 14,
  },
  cards: {
    gap: spacing.md,
  },
  trackCard: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.12)',
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
  trackCardPressed: {
    transform: [{ scale: 0.98 }],
  },
  trackLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    flex: 1,
  },
  trackIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackText: {
    flex: 1,
    gap: spacing.xs,
  },
  trackTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  trackSubtitle: {
    fontSize: 13,
    color: colors.muted,
  },
  explorePill: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 999,
    backgroundColor: colors.primary,
  },
  explorePillPressed: {
    opacity: 0.9,
  },
  exploreText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 12,
  },
  thumbnail: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipCard: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.12)',
    ...shadow.card,
    gap: spacing.xs,
  },
  tipLabel: {
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    color: colors.primary,
    fontWeight: '600',
  },
  tipText: {
    fontSize: 14,
    color: colors.text,
  },
  skeletonCard: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.12)',
    gap: spacing.sm,
  },
  skeletonIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: colors.border,
  },
  skeletonText: {
    height: 14,
    width: '70%',
    borderRadius: 8,
    backgroundColor: colors.border,
  },
  skeletonTextShort: {
    height: 10,
    width: '50%',
    borderRadius: 8,
    backgroundColor: colors.border,
  },
});
