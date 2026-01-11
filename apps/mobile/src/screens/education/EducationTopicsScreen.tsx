import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { Card } from '../../components/Card';
import { SearchInput } from '../../components/SearchInput';
import { Screen } from '../../components/Screen';
import { EducationRepository, type EducationTrack } from '../../features/education/EducationRepository';
import type { AppStackParamList } from '../../navigation/AppStack';
import { colors, radius, shadow, spacing } from '../../theme/tokens';
import { normalizeText } from '../../utils/normalizeText';

type RouteParams = AppStackParamList['EducationTopics'];

export function EducationTopicsScreen() {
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
                style={styles.backButton}
                onPress={() => navigation.goBack()}
              >
                <MaterialIcons name="chevron-left" size={22} color={colors.text} />
              </Pressable>
              <Text style={styles.title}>{track?.title ?? 'Tópicos'}</Text>
              <View style={styles.backPlaceholder} />
            </View>
            <Text style={styles.subtitle}>{track?.description ?? 'Escolha um tópico.'}</Text>
            <SearchInput
              value={searchValue}
              onChangeText={setSearchValue}
              placeholder="Buscar tópico..."
            />
          </View>
        )}
        ListEmptyComponent={
          !isLoading && !isError ? <Text style={styles.empty}>Nenhum tópico encontrado.</Text> : null
        }
        ListFooterComponent={
          isError ? (
            <View style={styles.errorCard}>
              <Text style={styles.errorText}>
                Não consegui carregar os tópicos. Tente de novo.
              </Text>
              <Pressable style={styles.retryButton} onPress={topicsQuery.refetch}>
                <Text style={styles.retryText}>Tentar de novo</Text>
              </Pressable>
            </View>
          ) : null
        }
        renderItem={({ item, index }) => {
          if (isLoading) {
            return (
              <Card style={styles.skeletonCard}>
                <View style={styles.skeletonRow}>
                  <View style={styles.skeletonIcon} />
                  <View style={styles.skeletonText}>
                    <View style={styles.skeletonLine} />
                    <View style={styles.skeletonLineShort} />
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
                    <View style={styles.iconWrapper}>
                      <MaterialIcons name={topic.icon as any} size={18} color={colors.primary} />
                    </View>
                    <View style={styles.topicText}>
                      <Text style={styles.topicTitle}>{topic.title}</Text>
                      <Text style={styles.topicSubtitle}>{topic.subtitle}</Text>
                    </View>
                  </View>
                  <View style={styles.timePill}>
                    <Text style={styles.timeText}>{topic.readTimeMinutes} min</Text>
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
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.2)',
  },
  backPlaceholder: {
    width: 36,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    fontSize: 13,
    color: 'rgba(100, 116, 139, 0.7)',
  },
  topicCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.12)',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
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
    backgroundColor: 'rgba(67, 56, 202, 0.12)',
  },
  topicText: {
    flex: 1,
    gap: spacing.xs,
  },
  topicTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  topicSubtitle: {
    fontSize: 12,
    color: colors.muted,
  },
  timePill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    backgroundColor: 'rgba(67, 56, 202, 0.1)',
  },
  timeText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  empty: {
    color: colors.muted,
    textAlign: 'center',
  },
  errorCard: {
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.3)',
    gap: spacing.sm,
    ...shadow.card,
  },
  errorText: {
    color: colors.text,
    fontSize: 13,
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
  skeletonCard: {
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.12)',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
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
    backgroundColor: colors.border,
  },
  skeletonText: {
    flex: 1,
    gap: spacing.xs,
  },
  skeletonLine: {
    width: '80%',
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.border,
  },
  skeletonLineShort: {
    width: '55%',
    height: 10,
    borderRadius: 6,
    backgroundColor: colors.border,
  },
});
