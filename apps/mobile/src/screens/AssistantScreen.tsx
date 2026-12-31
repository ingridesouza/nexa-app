import { Feather } from '@expo/vector-icons';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useEffect, useRef, useState } from 'react';
import type { DocumentPickerAsset } from 'expo-document-picker';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../components/Text';

import { Aurora } from '../components/Aurora';
import { Card } from '../components/Card';
import { ActionCard } from '../components/chat/ActionCard';
import { Bubble } from '../components/chat/Bubble';
import { Composer } from '../components/chat/Composer';
import { GhostButton } from '../components/GhostButton';
import { ImportResultCard } from '../components/ImportResultCard';
import { PageHeader } from '../components/PageHeader';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { useAuth } from '../contexts/AuthContext';
import { useColors } from '../contexts/ThemeContext';
import { useAssistant } from '../hooks/useAssistant';
import { MAX_FILES } from '../services/assistant';
import type { AppStackParamList } from '../navigation/AppStack';
import type { AppTabsParamList } from '../navigation/AppTabs';
import { contentFrame, radius, shadow, spacing } from '../theme/tokens';
import { pickAttachments } from '../utils/pickAttachment';

const SUGGESTIONS = [
  'Quais movimentações estão sem categoria?',
  'Quanto gastei no mês passado?',
  'Gastei 35 reais na padaria hoje',
];

function waitingText(count: number) {
  if (count === 0) {
    return 'Pensando...';
  }
  return count === 1 ? 'Lendo seu arquivo...' : `Lendo seus ${count} arquivos...`;
}

export function AssistantScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const colors = useColors();
  const { user } = useAuth();
  const { state, send, decide, consent, clear, sendError, choiceError } = useAssistant();
  const [draft, setDraft] = useState('');
  const [files, setFiles] = useState<DocumentPickerAsset[]>([]);
  const [pickError, setPickError] = useState('');
  const [consentDismissed, setConsentDismissed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const { params } = useRoute<RouteProp<AppTabsParamList, 'Assistant'>>();
  const scroll = useRef<ScrollView>(null);

  const data = state.data;
  const items = data?.items ?? [];
  const pending = send.isPending ? send.variables : undefined;
  const firstName = (user?.nickname || user?.full_name || '').trim().split(' ')[0];

  // A question chosen on another screen waits in the box; the person sends it.
  useEffect(() => {
    if (params?.prompt) {
      setDraft(params.prompt);
      navigation.setParams({ prompt: undefined } as never);
    }
  }, [params?.prompt, navigation]);

  const submit = (text: string, assets: DocumentPickerAsset[] = []) => {
    if (send.isPending || (!text.trim() && assets.length === 0)) {
      return;
    }
    setDraft('');
    setFiles([]);
    setPickError('');
    // A failed message goes back to the box so it is not lost.
    send.mutate(
      { text: text.trim(), assets },
      {
        onError: () => {
          setDraft(text);
          setFiles(assets);
        },
      },
    );
  };

  // Files only wait in the box; nothing leaves before the person taps send.
  const attach = async () => {
    if (!data || send.isPending) {
      return;
    }
    setPickError('');
    const picked = await pickAttachments(data.formats);
    const all = [...files, ...picked.assets];
    setFiles(all.slice(0, MAX_FILES));
    if (all.length > MAX_FILES) {
      setPickError(`São até ${MAX_FILES} arquivos por vez. Fiquei com os primeiros.`);
    } else if (picked.error) {
      setPickError(picked.error);
    }
  };

  // Statements waiting for permission can be saved with a single tap.
  const waiting = items
    .flatMap((item) => item.actions)
    .filter((action) => action.kind === 'IMPORT_STATEMENT' && action.status === 'PENDING');

  const saveAll = async () => {
    // One after the other: each file is compared with what the previous one saved.
    for (const action of waiting) {
      await decide.mutateAsync({ id: action.id, approve: true }).catch(() => {});
    }
  };

  const closeMenu = () => {
    setMenuOpen(false);
    setConfirmClear(false);
  };

  const askConsent = data?.configured && !data.consented;

  return (
    <Screen
      keyboardAvoiding
      contentStyle={styles.screen}
      backdrop={<Aurora style={styles.backdrop} fadeTo={colors.backgroundBottom} />}
    >
      <PageHeader
        title="Nilo"
        subtitle="Assistente com inteligência artificial"
        action={
          <Pressable
            onPress={() => setMenuOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Opções da conversa"
            style={[styles.menuButton, { backgroundColor: colors.surface }]}
          >
            <Feather name="more-horizontal" size={22} color={colors.text} />
          </Pressable>
        }
      />

      <ScrollView
        ref={scroll}
        style={styles.messages}
        contentContainerStyle={styles.messagesContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
      >
        {state.isLoading ? <ActivityIndicator color={colors.primary} /> : null}
        {state.isError ? (
          <Pressable onPress={() => state.refetch()} accessibilityRole="button">
            <Text style={{ color: colors.danger }}>
              Não foi possível abrir a conversa. Toque para tentar de novo.
            </Text>
          </Pressable>
        ) : null}

        {data && items.length === 0 && !send.isPending && files.length === 0 ? (
          <View style={styles.welcome}>
            <Text style={[styles.welcomeTitle, { color: colors.text }]}>
              Oi{firstName ? `, ${firstName}` : ''}.{'\n'}Me manda seu extrato?
            </Text>
            <Pressable
              onPress={attach}
              accessibilityRole="button"
              accessibilityLabel="Anexar extrato ou fatura"
              style={({ pressed }) => [
                styles.drop,
                shadow.card,
                { backgroundColor: colors.surface },
                pressed && { opacity: 0.8 },
              ]}
            >
              <Aurora style={styles.dropWash} />
              <View style={[styles.dropIcon, { backgroundColor: colors.primary }]}>
                <Feather name="paperclip" size={24} color="#FFFFFF" />
              </View>
              <Text style={[styles.dropTitle, { color: colors.text }]}>
                Anexar extrato ou fatura
              </Text>
              <Text style={[styles.consentText, { color: colors.muted }]}>
                {data.formats.description}
              </Text>
            </Pressable>
          </View>
        ) : null}

        {items.map((item) => (
          <View key={item.id} style={styles.entry}>
            {item.text || item.attachment_name ? (
              <Bubble role={item.role} text={item.text} attachmentName={item.attachment_name} />
            ) : null}
            {item.statement ? (
              <ImportResultCard
                result={item.statement}
                onReview={() =>
                  navigation.navigate('ImportReview', { importId: item.statement!.id })
                }
              />
            ) : null}
            {item.actions
              // Once saved, the result card above says it all.
              .filter((action) => !(item.statement && action.kind === 'IMPORT_STATEMENT'))
              .map((action) => (
                <ActionCard
                  key={action.id}
                  action={action}
                  busy={decide.isPending}
                  onDecide={(approve) => decide.mutate({ id: action.id, approve })}
                />
              ))}
          </View>
        ))}

        {waiting.length > 1 && !send.isPending ? (
          <PrimaryButton
            label={`Gravar os ${waiting.length} arquivos`}
            onPress={saveAll}
            disabled={decide.isPending}
          />
        ) : null}

        {pending ? (
          <View style={styles.entry}>
            {pending.assets?.map((asset, index) => (
              <Bubble
                key={`${index}-${asset.name}`}
                role="USER"
                text=""
                attachmentName={asset.name}
              />
            ))}
            {pending.text ? <Bubble role="USER" text={pending.text} /> : null}
            <View style={styles.typing} accessibilityLiveRegion="polite">
              <ActivityIndicator color={colors.primary} />
              <Text style={{ color: colors.muted }}>
                {waitingText(pending.assets?.length ?? 0)}
              </Text>
            </View>
          </View>
        ) : null}

        {askConsent && !consentDismissed ? (
          <Card style={styles.consent}>
            <Text style={[styles.consentTitle, { color: colors.text }]}>Posso conversar?</Text>
            <Text style={[styles.consentText, { color: colors.textSecondary }]}>
              Para responder, envio o que você escrever e anexar, e seus dados, a um serviço fora do
              Brasil.
            </Text>
            {showDetails ? (
              <Text style={[styles.consentText, { color: colors.textSecondary }]}>
                {data.consent_text}
                {'\n\n'}Nada entra no seu Nexa sem você conferir e permitir. Dá para retirar a
                permissão quando quiser.
              </Text>
            ) : null}
            <Pressable
              onPress={() => setShowDetails((value) => !value)}
              accessibilityRole="button"
              hitSlop={8}
            >
              <Text style={[styles.more, { color: colors.accent }]}>
                {showDetails ? 'Mostrar menos' : 'Saiba mais'}
              </Text>
            </Pressable>
            <PrimaryButton
              label="Permitir"
              onPress={() => consent.mutate(true)}
              disabled={consent.isPending}
            />
            <GhostButton label="Agora não" tone="muted" onPress={() => setConsentDismissed(true)} />
          </Card>
        ) : null}

        {askConsent && consentDismissed ? (
          <Pressable onPress={() => setConsentDismissed(false)} accessibilityRole="button">
            <Text style={[styles.link, { color: colors.accent }]}>
              A conversa está sem permissão. Toque para rever.
            </Text>
          </Pressable>
        ) : null}

        {data && !data.configured ? (
          <Bubble
            role="NOTICE"
            text="A conversa ainda não está ligada neste servidor. Você já pode anexar extratos e faturas."
          />
        ) : null}
      </ScrollView>

      {pickError || sendError || choiceError ? (
        <Text accessibilityRole="alert" style={{ color: colors.danger }}>
          {pickError || sendError || choiceError}
        </Text>
      ) : null}

      {data?.consented && !send.isPending && files.length === 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.suggestions}
          contentContainerStyle={styles.suggestionsContent}
        >
          {SUGGESTIONS.map((suggestion) => (
            <Pressable
              key={suggestion}
              onPress={() => submit(suggestion)}
              accessibilityRole="button"
              style={[styles.chip, { backgroundColor: colors.surface }]}
            >
              <Text style={[styles.chipText, { color: colors.text }]}>{suggestion}</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      <Composer
        value={draft}
        onChangeText={setDraft}
        onSend={() => submit(draft, files)}
        onAttach={attach}
        files={files.map((file) => file.name)}
        onRemoveFile={(index) => setFiles((current) => current.filter((_, i) => i !== index))}
        busy={send.isPending || !data}
        placeholder={data?.consented ? 'Escreva ou anexe' : 'Anexe um extrato'}
      />

      <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={closeMenu}>
        <Pressable
          style={[styles.overlay, { backgroundColor: colors.overlay }]}
          onPress={closeMenu}
        >
          <Pressable style={[styles.sheet, { backgroundColor: colors.surface }]}>
            <GhostButton
              label="Arquivos já importados"
              onPress={() => {
                closeMenu();
                navigation.navigate('Import');
              }}
            />
            {items.length > 0 ? (
              <GhostButton
                label={confirmClear ? 'Toque de novo para apagar' : 'Apagar conversa'}
                onPress={() => {
                  if (!confirmClear) {
                    setConfirmClear(true);
                    return;
                  }
                  clear.mutate();
                  closeMenu();
                }}
              />
            ) : null}
            {data?.consented ? (
              <GhostButton
                label="Retirar permissão"
                tone="muted"
                onPress={() => {
                  consent.mutate(false);
                  setConsentDismissed(true);
                  closeMenu();
                }}
              />
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    ...contentFrame,
    paddingBottom: 0,
    gap: spacing.sm,
  },
  menuButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  messages: {
    flex: 1,
  },
  messagesContent: {
    flexGrow: 1,
    justifyContent: 'flex-end',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  entry: {
    gap: spacing.sm,
  },
  typing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  consent: {
    gap: spacing.sm,
  },
  more: {
    fontSize: 13,
    fontWeight: '700',
  },
  welcome: {
    gap: spacing.lg,
  },
  welcomeTitle: {
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -1,
  },
  backdrop: {
    bottom: '62%',
  },
  drop: {
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.xl,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.md,
    overflow: 'hidden',
  },
  dropWash: {
    bottom: '35%',
  },
  dropIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropTitle: {
    fontSize: 17,
    fontWeight: '500',
  },
  consentTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  consentText: {
    fontSize: 13,
    lineHeight: 19,
  },
  link: {
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: spacing.sm,
  },
  suggestions: {
    flexGrow: 0,
  },
  suggestionsContent: {
    gap: spacing.sm,
  },
  chip: {
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    minHeight: 40,
    justifyContent: 'center',
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: spacing.lg,
  },
  sheet: {
    ...contentFrame,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.md,
  },
});
