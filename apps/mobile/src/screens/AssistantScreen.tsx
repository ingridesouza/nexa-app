import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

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
import type { AppStackParamList } from '../navigation/AppStack';
import { contentFrame, radius, spacing, withAlpha } from '../theme/tokens';
import { pickAttachment } from '../utils/pickAttachment';

const SUGGESTIONS = [
  'Organize minhas movimentações',
  'Quanto gastei no mês passado?',
  'Gastei 35 reais na padaria hoje',
];

export function AssistantScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const colors = useColors();
  const { user } = useAuth();
  const { state, send, decide, consent, clear, sendError } = useAssistant();
  const [draft, setDraft] = useState('');
  const [pickError, setPickError] = useState('');
  const [consentDismissed, setConsentDismissed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const scroll = useRef<ScrollView>(null);

  const data = state.data;
  const items = data?.items ?? [];
  const pending = send.isPending ? send.variables : undefined;
  const firstName = (user?.nickname || user?.full_name || '').trim().split(' ')[0];

  const submit = (text: string) => {
    if (send.isPending || !text.trim()) {
      return;
    }
    setDraft('');
    setPickError('');
    // A failed message goes back to the box so it is not lost.
    send.mutate({ text: text.trim() }, { onError: () => setDraft(text) });
  };

  const attach = async () => {
    if (!data || send.isPending) {
      return;
    }
    setPickError('');
    const { asset, error } = await pickAttachment(data.formats);
    if (error) {
      setPickError(error);
    }
    if (asset) {
      const text = draft.trim();
      setDraft('');
      send.mutate({ text, asset }, { onError: () => setDraft(text) });
    }
  };

  const closeMenu = () => {
    setMenuOpen(false);
    setConfirmClear(false);
  };

  const askConsent = data?.configured && !data.consented;

  return (
    <Screen keyboardAvoiding contentStyle={styles.screen}>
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
            <MaterialIcons name="more-horiz" size={22} color={colors.text} />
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

        {data && items.length === 0 ? (
          <Bubble
            role="ASSISTANT"
            text={`Oi${firstName ? `, ${firstName}` : ''}. Anexe um extrato ou uma fatura que eu leio e registro suas movimentações.`}
          />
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
            {item.actions.map((action) => (
              <ActionCard
                key={action.id}
                action={action}
                busy={decide.isPending}
                onDecide={(approve) => decide.mutate({ id: action.id, approve })}
              />
            ))}
          </View>
        ))}

        {pending ? (
          <View style={styles.entry}>
            <Bubble role="USER" text={pending.text} attachmentName={pending.asset?.name} />
            <View style={styles.typing} accessibilityLiveRegion="polite">
              <ActivityIndicator color={colors.primary} />
              <Text style={{ color: colors.muted }}>
                {pending.asset ? 'Lendo seu arquivo...' : 'Pensando...'}
              </Text>
            </View>
          </View>
        ) : null}

        {askConsent && !consentDismissed ? (
          <Card style={styles.consent}>
            <Text style={[styles.consentTitle, { color: colors.text }]}>
              Posso ler e conversar sobre seus dados?
            </Text>
            <Text style={[styles.consentText, { color: colors.textSecondary }]}>
              {data.consent_text}
            </Text>
            <Text style={[styles.consentText, { color: colors.textSecondary }]}>
              Nada muda no seu Nexa sem você permitir, e você pode retirar essa permissão quando
              quiser.
            </Text>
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

      {pickError || sendError ? (
        <Text accessibilityRole="alert" style={{ color: colors.danger }}>
          {pickError || sendError}
        </Text>
      ) : null}

      {data?.consented && !send.isPending ? (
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
              style={[styles.chip, { backgroundColor: withAlpha(colors.primary, 0.08) }]}
            >
              <Text style={[styles.chipText, { color: colors.primary }]}>{suggestion}</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      <Composer
        value={draft}
        onChangeText={setDraft}
        onSend={() => submit(draft)}
        onAttach={attach}
        busy={send.isPending || !data}
        placeholder={data?.consented ? 'Escreva ou anexe' : 'Anexe um extrato'}
      />

      <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={closeMenu}>
        <Pressable style={[styles.overlay, { backgroundColor: colors.overlay }]} onPress={closeMenu}>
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
