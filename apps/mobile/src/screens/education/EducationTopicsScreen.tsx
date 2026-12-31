import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../../components/Text';

import { Card } from '../../components/Card';
import { SearchInput } from '../../components/SearchInput';
import { Screen } from '../../components/Screen';
import { useColors } from '../../contexts/ThemeContext';
import { EducationRepository, type EducationTrack } from '../../features/education/EducationRepository';
import type { AppStackParamList } from '../../navigation/AppStack';
import { radius, shadow, spacing, withAlpha } from '../../theme/tokens';
import { normalizeText } from '../../utils/normalizeText';

type RouteParams = AppStackParamList['EducationTopics'];

export function EducationTopicsScreen() {
  const colors = useColors();
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const route = useRoute();
  const params = route.params as RouteParams;
  const [searchValue, setSearchValue] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const tracksQuery = useQuery({
    queryKey: ['education-tracks'],
    queryFn: EducationRepository.getTracks,
  });

  const topicsQuery = useQuery({
    queryKey: ['education-topics', params.trackId],
    queryFn: () => EducationRepository.getTopics(params.trackId),
  });

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchValue.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchValue]);

  const track = useMemo(
    () => tracksQuery.data?.find((item) => item.id === params.trackId),
    [params.trackId, tracksQuery.data],
  );

  const normalizedQuery = normalizeText(debouncedSearch);
  const topics = useMemo(() => {
    const list = topicsQuery.data ?? [];
    if (!normalizedQuery) {
      return list;
    }
    return list.filter((topic) => normalizeText(topic.title).includes(normalizedQuery));
  }, [normalizedQuery, topicsQuery.data]);

  const isLoading = topicsQuery.isLoading;
  const isError = topicsQuery.isError;

  return (
    <Screen contentStyle={styles.screen}>
      <FlatList
        data={isLoading ? Array.from({ length: 4 }).map((_, index) => ({ id: `s-${index}` })) : topics}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={(
          <View style={styles.header}>
            <View style={styles.topBar}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Voltar"
                style={[styles.backButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
                onPress={() => navigation.goBack()}
              >
                <MaterialIcons name="chevron-left" size={22} color={colors.text} />
              </Pressable>
              <Text style={[styles.title, { color: colors.text }]}>{track?.title ?? 'Tópicos'}</Text>
              <View style={styles.backPlaceholder} />
            </View>
            <Text style={[styles.subtitle, { color: colors.muted }]}>{track?.description ?? 'Escolha um tópico.'}</Text>
            <SearchInput
              value={searchValue}
              onChangeText={setSearchValue}
              placeholder="Buscar tópico..."
            />
          </View>
        )}
        ListEmptyComponent={
          !isLoading && !isError ? <Text style={[styles.empty, { color: colors.muted }]}>Nenhum tópico encontrado.</Text> : null
        }
        ListFooterComponent={
          isError ? (
            <View
              style={[
                styles.errorCard,
                { backgroundColor: colors.surface, borderColor: withAlpha(colors.danger, 0.3) },
              ]}
            >
              <Text style={[styles.errorText, { color: colors.text }]}>
                Não consegui carregar os tópicos. Tente de novo.
              </Text>
              <Pressable
                style={[styles.retryButton, { borderColor: withAlpha(colors.primary, 0.3) }]}
                onPress={() => topicsQuery.refetch()}
              >
                <Text style={[styles.retryText, { color: colors.primary }]}>Tentar de novo</Text>
              </Pressable>
            </View>
          ) : null
        }
        renderItem={({ item, index }) => {
          if (isLoading) {
            return (
              <Card style={styles.skeletonCard}>
                <View style={styles.skeletonRow}>
                  <View style={[styles.skeletonIcon, { backgroundColor: colors.border }]} />
                  <View style={styles.skeletonText}>
                    <View style={[styles.skeletonLine, { backgroundColor: colors.border }]} />
                    <View style={[styles.skeletonLineShort, { backgroundColor: colors.border }]} />
                  </View>
                </View>
              </Card>
            );
          }

          const topic = item as typeof topics[number];
          return (
            <Pressable
              onPress={() => navigation.navigate('EducationArticle', { topicId: topic.id })}
              accessibilityRole="button"
            >
              {({ pressed }) => (
                <Card style={[styles.topicCard, pressed && styles.topicCardPressed]}>
                  <View style={styles.topicLeft}>
                    <View style={[styles.iconWrapper, { backgroundColor: withAlpha(colors.primary, 0.12) }]}>
                      <MaterialIcons name={topic.icon as any} size={18} color={colors.primary} />
                    </View>
                    <View style={styles.topicText}>
                      <Text style={[styles.topicTitle, { color: colors.text }]}>{topic.title}</Text>
                      <Text style={[styles.topicSubtitle, { color: colors.muted }]}>{topic.subtitle}</Text>
                    </View>
                  </View>
                  <View style={[styles.timePill, { backgroundColor: withAlpha(colors.primary, 0.1) }]}>
                    <Text style={[styles.timeText, { color: colors.primary }]}>{topic.readTimeMinutes} min</Text>
                  </View>
                </Card>
              )}
            </Pressable>
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  header: {
    gap: spacing.md,
    marginBottom: spacing.sm,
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
    fontSize: 18,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 13,
  },
  topicCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md,
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
  topicCardPressed: {
    transform: [{ scale: 0.98 }],
  },
  topicLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  iconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topicText: {
    flex: 1,
    gap: spacing.xs,
  },
  topicTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  topicSubtitle: {
    fontSize: 12,
  },
  timePill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
  },
  timeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  empty: {
    textAlign: 'center',
  },
  errorCard: {
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.sm,
    ...shadow.card,
  },
  errorText: {
    fontSize: 13,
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
  skeletonCard: {
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
  },
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  skeletonIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
  },
  skeletonText: {
    flex: 1,
    gap: spacing.xs,
  },
  skeletonLine: {
    width: '80%',
    height: 12,
    borderRadius: 6,
  },
  skeletonLineShort: {
    width: '55%',
    height: 10,
    borderRadius: 6,
  },
});
