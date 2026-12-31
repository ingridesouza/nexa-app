import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../components/Text';

import { Card } from '../components/Card';
import { Screen } from '../components/Screen';
import { useColors } from '../contexts/ThemeContext';
import { EducationRepository, type EducationTrack } from '../features/education/EducationRepository';
import type { AppStackParamList } from '../navigation/AppStack';
import { radius, shadow, spacing } from '../theme/tokens';


const tipOfDay =
  'Um passo por vez já é caminho. O importante é começar de um jeito leve.';

const accentMap: Record<EducationTrack['accent'], { primary: string; light: string }> = {
  primary: { primary: '#0F766E', light: '#CCFBF1' },
  income: { primary: '#14b8a6', light: '#ccfbf1' },
  expense: { primary: '#DC2626', light: '#FEE2E2' },
  blue: { primary: '#1E3A8A', light: '#DBEAFE' },
  indigo: { primary: '#0F766E', light: '#CCFBF1' },
};

export function LearnScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const colors = useColors();

  const tracksQuery = useQuery({
    queryKey: ['education-tracks'],
    queryFn: EducationRepository.getTracks,
  });

  const tracks = tracksQuery.data ?? [];
  const showSkeletons = tracksQuery.isLoading && tracks.length === 0;

  return (
    <Screen scroll contentStyle={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Entender melhor</Text>
        <Text style={[styles.headline, { color: colors.text }]}>Dicas para sua calma financeira</Text>
        <Text style={[styles.description, { color: colors.muted }]}>
          Como você está se sentindo hoje? Escolha um caminho para começar a organizar seus
          sentimentos e números.
        </Text>
      </View>

      <View style={styles.cards}>
        {showSkeletons
          ? Array.from({ length: 3 }).map((_, index) => (
              <View
                key={`skeleton-${index}`}
                style={[styles.skeletonCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <View style={[styles.skeletonIcon, { backgroundColor: colors.border }]} />
                <View style={[styles.skeletonText, { backgroundColor: colors.border }]} />
                <View style={[styles.skeletonTextShort, { backgroundColor: colors.border }]} />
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
                      <Text style={[styles.trackTitle, { color: colors.text }]}>{track.title}</Text>
                      <Text style={[styles.trackSubtitle, { color: colors.muted }]}>{track.subtitle}</Text>
                      <Pressable
                        onPress={() => navigation.navigate('EducationTopics', { trackId: track.id })}
                        accessibilityRole="button"
                        style={({ pressed: pillPressed }) => [
                          styles.explorePill,
                          { backgroundColor: colors.primary },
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

      <View style={[styles.tipCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.tipLabel, { color: colors.primary }]}>Dica de hoje</Text>
        <Text style={[styles.tipText, { color: colors.text }]}>{tipOfDay}</Text>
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
  },
  headline: {
    fontSize: 24,
    fontWeight: '700',
  },
  description: {
    fontSize: 14,
  },
  cards: {
    gap: spacing.md,
  },
  trackCard: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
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
  },
  trackSubtitle: {
    fontSize: 13,
  },
  explorePill: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 999,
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
    borderWidth: 1,
    ...shadow.card,
    gap: spacing.xs,
  },
  tipLabel: {
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    fontWeight: '600',
  },
  tipText: {
    fontSize: 14,
  },
  skeletonCard: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    gap: spacing.sm,
  },
  skeletonIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
  },
  skeletonText: {
    height: 14,
    width: '70%',
    borderRadius: 8,
  },
  skeletonTextShort: {
    height: 10,
    width: '50%',
    borderRadius: 8,
  },
});
