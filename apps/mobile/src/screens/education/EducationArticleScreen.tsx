import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '../../components/PrimaryButton';
import { Screen } from '../../components/Screen';
import { EducationRepository } from '../../features/education/EducationRepository';
import type { AppStackParamList } from '../../navigation/AppStack';
import { colors, radius, shadow, spacing } from '../../theme/tokens';

type RouteParams = AppStackParamList['EducationArticle'];

const chips = ['Prático', 'Sem julgamento'];

export function EducationArticleScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const route = useRoute();
  const params = route.params as RouteParams;

  const topicQuery = useQuery({
    queryKey: ['education-topic', params.topicId],
    queryFn: () => EducationRepository.getTopicById(params.topicId),
  });

  const topic = topicQuery.data;

  const handleCta = (action?: string) => {
    if (!action) {
      return;
    }
    switch (action) {
      case 'create_expense':
        navigation.navigate('CreateTransaction', { kind: 'EXPENSE' });
        return;
      case 'create_income':
        navigation.navigate('CreateTransaction', { kind: 'INCOME' });
        return;
      case 'planning':
        navigation.navigate('Tabs', { screen: 'Plan' });
        return;
      case 'decision':
        navigation.navigate('Tabs', { screen: 'Decision' });
        return;
      default:
        return;
    }
  };

  return (
    <Screen contentStyle={styles.screen}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar"
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <MaterialIcons name="chevron-left" size={22} color={colors.text} />
          </Pressable>
          <Text style={styles.title}>Leitura</Text>
          <View style={styles.backPlaceholder} />
        </View>

        {topicQuery.isLoading ? (
          <View style={styles.loadingCard}>
            <View style={styles.loadingLine} />
            <View style={styles.loadingLineShort} />
            <View style={styles.loadingParagraph} />
          </View>
        ) : topic ? (
          <View style={styles.article}>
            <Text style={styles.articleTitle}>{topic.title}</Text>
            <Text style={styles.articleSubtitle}>{topic.subtitle}</Text>

            <View style={styles.chips}>
              <View style={styles.chip}>
                <Text style={styles.chipText}>{topic.readTimeMinutes} min</Text>
              </View>
              {chips.map((label) => (
                <View key={label} style={styles.chipMuted}>
                  <Text style={styles.chipMutedText}>{label}</Text>
                </View>
              ))}
            </View>

            {topic.sections.map((section) => (
              <View key={section.heading} style={styles.section}>
                <Text style={styles.sectionHeading}>{section.heading}</Text>
                <Text style={styles.sectionBody}>{section.body}</Text>
                {section.bullets ? (
                  <View style={styles.bullets}>
                    {section.bullets.map((bullet) => (
                      <View key={bullet} style={styles.bulletRow}>
                        <View style={styles.bulletDot} />
                        <Text style={styles.bulletText}>{bullet}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            ))}

            {topic.disclaimer ? <Text style={styles.disclaimer}>{topic.disclaimer}</Text> : null}

            {topic.cta ? (
              <PrimaryButton
                label={topic.cta.label}
                onPress={() => handleCta(topic.cta?.action)}
              />
            ) : null}
          </View>
        ) : (
          <View style={styles.loadingCard}>
            <Text style={styles.errorText}>Não encontrei esse conteúdo.</Text>
            <Pressable style={styles.retryButton} onPress={() => navigation.goBack()}>
              <Text style={styles.retryText}>Voltar</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.2)',
  },
  backPlaceholder: {
    width: 36,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  article: {
    gap: spacing.md,
  },
  articleTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
  },
  articleSubtitle: {
    fontSize: 14,
    color: 'rgba(100, 116, 139, 0.75)',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    backgroundColor: 'rgba(67, 56, 202, 0.12)',
  },
  chipText: {
    color: colors.primary,
    fontWeight: '600',
    fontSize: 12,
  },
  chipMuted: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    backgroundColor: 'rgba(148, 163, 184, 0.12)',
  },
  chipMutedText: {
    color: colors.muted,
    fontWeight: '600',
    fontSize: 12,
  },
  section: {
    gap: spacing.xs,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  sectionBody: {
    fontSize: 14,
    color: colors.muted,
    lineHeight: 20,
  },
  bullets: {
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  bulletRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
    marginTop: 6,
  },
  bulletText: {
    flex: 1,
    fontSize: 13,
    color: colors.muted,
    lineHeight: 18,
  },
  disclaimer: {
    fontSize: 12,
    color: 'rgba(100, 116, 139, 0.7)',
    borderRadius: radius.md,
    padding: spacing.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.12)',
    ...shadow.card,
  },
  loadingCard: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.12)',
    gap: spacing.sm,
    ...shadow.card,
  },
  loadingLine: {
    height: 16,
    width: '80%',
    borderRadius: 8,
    backgroundColor: colors.border,
  },
  loadingLineShort: {
    height: 12,
    width: '55%',
    borderRadius: 8,
    backgroundColor: colors.border,
  },
  loadingParagraph: {
    height: 120,
    borderRadius: 12,
    backgroundColor: colors.border,
  },
  errorText: {
    fontSize: 14,
    color: colors.text,
  },
  retryButton: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'rgba(67, 56, 202, 0.3)',
  },
  retryText: {
    color: colors.primary,
    fontWeight: '600',
  },
});
