import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../../components/Text';

import { PrimaryButton } from '../../components/PrimaryButton';
import { Screen } from '../../components/Screen';
import { useColors } from '../../contexts/ThemeContext';
import { EducationRepository } from '../../features/education/EducationRepository';
import type { AppStackParamList } from '../../navigation/AppStack';
import { radius, shadow, spacing, withAlpha } from '../../theme/tokens';

type RouteParams = AppStackParamList['EducationArticle'];

const chips = ['Prático', 'Sem julgamento'];

export function EducationArticleScreen() {
  const colors = useColors();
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
        navigation.navigate('Decision');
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
            style={[styles.backButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => navigation.goBack()}
          >
            <MaterialIcons name="chevron-left" size={22} color={colors.text} />
          </Pressable>
          <Text style={[styles.title, { color: colors.text }]}>Leitura</Text>
          <View style={styles.backPlaceholder} />
        </View>

        {topicQuery.isLoading ? (
          <View style={[styles.loadingCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={[styles.loadingLine, { backgroundColor: colors.border }]} />
            <View style={[styles.loadingLineShort, { backgroundColor: colors.border }]} />
            <View style={[styles.loadingParagraph, { backgroundColor: colors.border }]} />
          </View>
        ) : topic ? (
          <View style={styles.article}>
            <Text style={[styles.articleTitle, { color: colors.text }]}>{topic.title}</Text>
            <Text style={[styles.articleSubtitle, { color: colors.muted }]}>{topic.subtitle}</Text>

            <View style={styles.chips}>
              <View style={[styles.chip, { backgroundColor: withAlpha(colors.primary, 0.12) }]}>
                <Text style={[styles.chipText, { color: colors.primary }]}>{topic.readTimeMinutes} min</Text>
              </View>
              {chips.map((label) => (
                <View key={label} style={[styles.chipMuted, { backgroundColor: withAlpha(colors.muted, 0.12) }]}>
                  <Text style={[styles.chipMutedText, { color: colors.muted }]}>{label}</Text>
                </View>
              ))}
            </View>

            {topic.sections.map((section) => (
              <View key={section.heading} style={styles.section}>
                <Text style={[styles.sectionHeading, { color: colors.text }]}>{section.heading}</Text>
                <Text style={[styles.sectionBody, { color: colors.muted }]}>{section.body}</Text>
                {section.bullets ? (
                  <View style={styles.bullets}>
                    {section.bullets.map((bullet) => (
                      <View key={bullet} style={styles.bulletRow}>
                        <View style={[styles.bulletDot, { backgroundColor: colors.primary }]} />
                        <Text style={[styles.bulletText, { color: colors.muted }]}>{bullet}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            ))}

            {topic.disclaimer ? (
              <Text
                style={[
                  styles.disclaimer,
                  { color: colors.muted, backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                {topic.disclaimer}
              </Text>
            ) : null}

            {topic.cta ? (
              <PrimaryButton
                label={topic.cta.label}
                onPress={() => handleCta(topic.cta?.action)}
              />
            ) : null}
          </View>
        ) : (
          <View style={[styles.loadingCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.errorText, { color: colors.text }]}>Não encontrei esse conteúdo.</Text>
            <Pressable
              style={[styles.retryButton, { borderColor: withAlpha(colors.primary, 0.3) }]}
              onPress={() => navigation.goBack()}
            >
              <Text style={[styles.retryText, { color: colors.primary }]}>Voltar</Text>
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
    borderWidth: 1,
  },
  backPlaceholder: {
    width: 36,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
  },
  article: {
    gap: spacing.md,
  },
  articleTitle: {
    fontSize: 24,
    fontWeight: '700',
  },
  articleSubtitle: {
    fontSize: 14,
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
  },
  chipText: {
    fontWeight: '600',
    fontSize: 12,
  },
  chipMuted: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
  },
  chipMutedText: {
    fontWeight: '600',
    fontSize: 12,
  },
  section: {
    gap: spacing.xs,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '700',
  },
  sectionBody: {
    fontSize: 14,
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
    marginTop: 6,
  },
  bulletText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  disclaimer: {
    fontSize: 12,
    borderRadius: radius.md,
    padding: spacing.sm,
    borderWidth: 1,
    ...shadow.card,
  },
  loadingCard: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.sm,
    ...shadow.card,
  },
  loadingLine: {
    height: 16,
    width: '80%',
    borderRadius: 8,
  },
  loadingLineShort: {
    height: 12,
    width: '55%',
    borderRadius: 8,
  },
  loadingParagraph: {
    height: 120,
    borderRadius: 12,
  },
  errorText: {
    fontSize: 14,
  },
  retryButton: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  retryText: {
    fontWeight: '600',
  },
});
