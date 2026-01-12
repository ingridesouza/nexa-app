import { MaterialIcons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { LabeledField } from '../components/LabeledField';
import { MeshBackground } from '../components/MeshBackground';
import { PrimaryButton } from '../components/PrimaryButton';
import { ProfileHeader } from '../components/ProfileHeader';
import { Screen } from '../components/Screen';
import { SectionCard } from '../components/SectionCard';
import { useAuth } from '../contexts/AuthContext';
import { useMeQuery, useUpdateMeMutation } from '../hooks/useMe';
import { colors, radius, shadow, spacing } from '../theme/tokens';
import type { User } from '../types/user';
import { formatPhoneNumber, normalizePhoneNumber } from '../utils/formatPhoneNumber';

type ProfileForm = {
  full_name: string;
  nickname: string;
  bio: string;
  country: string;
  phone_number: string;
};

type StatusMessage = { type: 'success' | 'error'; text: string };

const MAX_NAME = 80;
const MAX_NICKNAME = 30;
const MAX_BIO = 240;

const buildForm = (profile?: User | null): ProfileForm => ({
  full_name: profile?.full_name ?? '',
  nickname: profile?.nickname ?? '',
  bio: profile?.bio ?? '',
  country: profile?.country ?? 'Brasil',
  phone_number: profile?.phone_number ?? '',
});

const getDisplayName = (profile?: User | null) => {
  if (!profile) {
    return 'Perfil';
  }
  const nickname = profile.nickname?.trim();
  if (nickname) {
    return nickname;
  }
  const fullName = profile.full_name?.trim();
  if (fullName) {
    return fullName;
  }
  return profile.email;
};

const validatePhoneNumber = (value: string) => {
  if (!value) {
    return '';
  }
  const cleaned = normalizePhoneNumber(value);
  if (!/^\+?\d+$/.test(cleaned)) {
    return 'Telefone deve conter apenas números, com opcional + no início.';
  }
  const digits = cleaned.startsWith('+') ? cleaned.slice(1) : cleaned;
  if (digits.length < 8 || digits.length > 15) {
    return 'Telefone deve ter entre 8 e 15 dígitos.';
  }
  return '';
};

export function ProfileScreen() {
  const { user, signOut, isLoading } = useAuth();
  const meQuery = useMeQuery({ enabled: !isLoading, initialData: user ?? undefined });
  const updateMutation = useUpdateMeMutation();
  const profile = meQuery.data ?? user;

  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState<ProfileForm>(() => buildForm(profile));
  const [statusMessage, setStatusMessage] = useState<StatusMessage | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof ProfileForm, string>>>({});

  useEffect(() => {
    if (profile && !isEditing) {
      setForm(buildForm(profile));
      setFieldErrors({});
    }
  }, [profile, isEditing]);

  const displayName = useMemo(() => getDisplayName(profile), [profile]);
  const formattedPhone = useMemo(
    () => formatPhoneNumber(profile?.phone_number),
    [profile?.phone_number],
  );

  const handleChange = (key: keyof ProfileForm) => (value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: '' }));
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setForm(buildForm(profile));
    setStatusMessage(null);
    setFieldErrors({});
  };

  const handleSave = () => {
    setStatusMessage(null);
    const errors: Partial<Record<keyof ProfileForm, string>> = {};
    const fullNameValue = form.full_name.trim();
    const nicknameValue = form.nickname.trim();
    const bioValue = form.bio.trim();

    if (fullNameValue.length > MAX_NAME) {
      errors.full_name = `Nome deve ter no máximo ${MAX_NAME} caracteres.`;
    }
    if (nicknameValue.length > MAX_NICKNAME) {
      errors.nickname = `Apelido deve ter no máximo ${MAX_NICKNAME} caracteres.`;
    }
    if (bioValue.length > MAX_BIO) {
      errors.bio = `Bio deve ter no máximo ${MAX_BIO} caracteres.`;
    }

    const phoneError = validatePhoneNumber(form.phone_number.trim());
    if (phoneError) {
      errors.phone_number = phoneError;
    }

    if (Object.values(errors).some((value) => value)) {
      setFieldErrors(errors);
      return;
    }

    const payload = {
      full_name: fullNameValue,
      nickname: nicknameValue,
      bio: bioValue,
      country: form.country.trim() || 'Brasil',
      phone_number: normalizePhoneNumber(form.phone_number),
    };

    updateMutation.mutate(payload, {
      onSuccess: () => {
        setIsEditing(false);
        setStatusMessage({ type: 'success', text: 'Perfil atualizado.' });
      },
      onError: () => {
        setStatusMessage({ type: 'error', text: 'Não consegui salvar agora. Tente de novo.' });
      },
    });
  };

  const refreshControl = (
    <RefreshControl
      refreshing={meQuery.isRefetching}
      onRefresh={() => meQuery.refetch()}
      tintColor={colors.primary}
    />
  );

  const bioCount = `${form.bio.trim().length}/${MAX_BIO}`;
  const showActions = isEditing;

  return (
    <Screen
      scroll
      keyboardAvoiding
      keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0}
      contentStyle={styles.container}
      gradientColors={[colors.backgroundMesh, colors.backgroundBottom]}
      refreshControl={refreshControl}
    >
      <MeshBackground />

      <View style={styles.header}>
        <View style={styles.headerInfo}>
          <ProfileHeader
            name={displayName}
            avatarUrl={profile?.avatar_url}
            fallbackText={profile?.email}
          />
        </View>
        <Pressable
          onPress={() => setIsEditing(true)}
          disabled={isEditing}
          accessibilityRole="button"
          accessibilityLabel="Editar perfil"
          style={({ pressed }) => [
            styles.editButton,
            pressed && !isEditing ? styles.editButtonPressed : null,
            isEditing ? styles.editButtonDisabled : null,
          ]}
        >
          <MaterialIcons name="edit" size={16} color={colors.primary} />
          <Text style={styles.editButtonText}>{isEditing ? 'Editando' : 'Editar'}</Text>
        </Pressable>
      </View>

      {meQuery.isLoading && !profile ? (
        <SectionCard title="Carregando perfil" subtitle="Isso leva só alguns segundos.">
          <Text style={styles.helperText}>Carregando seu perfil...</Text>
        </SectionCard>
      ) : null}

      {meQuery.isError ? (
        <SectionCard title="Não foi possível carregar" subtitle="Tente novamente.">
          <Text style={styles.errorText}>Não consegui carregar seus dados agora.</Text>
          <Pressable
            onPress={() => meQuery.refetch()}
            style={({ pressed }) => [styles.retryButton, pressed ? styles.retryPressed : null]}
            accessibilityRole="button"
            accessibilityLabel="Tentar carregar perfil novamente"
          >
            <Text style={styles.retryButtonText}>Tentar de novo</Text>
          </Pressable>
        </SectionCard>
      ) : null}

      {statusMessage ? (
        <View
          style={[
            styles.statusBanner,
            statusMessage.type === 'success' ? styles.statusSuccess : styles.statusError,
          ]}
        >
          <Text style={styles.statusText}>{statusMessage.text}</Text>
        </View>
      ) : null}

      <SectionCard
        title="Informações pessoais"
        subtitle="O jeito que você se apresenta."
      >
        <LabeledField
          label="Nome completo"
          value={isEditing ? form.full_name : profile?.full_name ?? ''}
          placeholder="Seu nome"
          editable={isEditing}
          onChangeText={handleChange('full_name')}
          maxLength={MAX_NAME}
          helperText={fieldErrors.full_name}
          helperTone={fieldErrors.full_name ? 'error' : 'muted'}
          accessibilityLabel="Nome completo"
        />
        <LabeledField
          label="Apelido"
          value={isEditing ? form.nickname : profile?.nickname ?? ''}
          placeholder="Como você quer ser chamado"
          editable={isEditing}
          onChangeText={handleChange('nickname')}
          maxLength={MAX_NICKNAME}
          helperText={fieldErrors.nickname}
          helperTone={fieldErrors.nickname ? 'error' : 'muted'}
          accessibilityLabel="Apelido"
        />
        <LabeledField
          label="País"
          value={isEditing ? form.country : profile?.country ?? ''}
          placeholder="Brasil"
          editable={isEditing}
          onChangeText={handleChange('country')}
          accessibilityLabel="País"
        />
        <LabeledField
          label="Bio"
          value={isEditing ? form.bio : profile?.bio ?? ''}
          placeholder="Conte um pouco sobre você"
          editable={isEditing}
          multiline
          maxLength={MAX_BIO}
          onChangeText={handleChange('bio')}
          rightLabel={isEditing ? bioCount : undefined}
          helperText={fieldErrors.bio}
          helperTone={fieldErrors.bio ? 'error' : 'muted'}
          accessibilityLabel="Bio"
        />
      </SectionCard>

      <SectionCard
        title="Contato"
        subtitle="Como falamos com você."
      >
        <LabeledField
          label="Email"
          value={profile?.email ?? ''}
          readOnly
          editable={false}
          accessibilityLabel="Email"
        />
        <LabeledField
          label="Telefone"
          value={isEditing ? form.phone_number : formattedPhone}
          placeholder="(00) 00000-0000"
          editable={isEditing}
          onChangeText={handleChange('phone_number')}
          keyboardType="phone-pad"
          helperText={fieldErrors.phone_number}
          helperTone={fieldErrors.phone_number ? 'error' : 'muted'}
          accessibilityLabel="Telefone"
        />
        <Text style={styles.privacyText}>
          Seus dados ficam protegidos. Você controla o que preenche aqui.
        </Text>
      </SectionCard>

      <SectionCard
        title="Ações"
        subtitle="Controle da sua conta."
      >
        <Pressable
          onPress={signOut}
          accessibilityRole="button"
          accessibilityLabel="Sair da conta"
          style={({ pressed }) => [styles.actionRow, pressed ? styles.actionPressed : null]}
        >
          <View style={styles.actionLeft}>
            <MaterialIcons name="logout" size={18} color={colors.danger} />
            <Text style={styles.actionText}>Sair</Text>
          </View>
          <MaterialIcons name="chevron-right" size={18} color={colors.muted} />
        </Pressable>
        <View style={styles.actionRowDisabled}>
          <View style={styles.actionLeft}>
            <MaterialIcons name="delete-outline" size={18} color={colors.muted} />
            <Text style={styles.actionTextDisabled}>Excluir conta</Text>
          </View>
          <Text style={styles.actionHint}>Em breve</Text>
        </View>
      </SectionCard>

      {showActions ? (
        <View style={styles.footerActions}>
          <PrimaryButton
            label={updateMutation.isPending ? 'Salvando...' : 'Salvar'}
            onPress={handleSave}
            disabled={updateMutation.isPending}
            accessibilityLabel="Salvar perfil"
            pressScale={0.98}
          />
          <Pressable
            onPress={handleCancel}
            style={({ pressed }) => [styles.cancelButton, pressed ? styles.cancelPressed : null]}
            accessibilityRole="button"
            accessibilityLabel="Cancelar edição do perfil"
          >
            <Text style={styles.cancelButtonText}>Cancelar</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={styles.footerSpacer} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
    paddingBottom: spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  headerInfo: {
    flex: 1,
    minWidth: 0,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.25)',
  },
  editButtonPressed: {
    transform: [{ scale: 0.98 }],
  },
  editButtonDisabled: {
    opacity: 0.6,
  },
  editButtonText: {
    color: colors.primary,
    fontWeight: '600',
  },
  helperText: {
    color: colors.muted,
    fontSize: 13,
  },
  errorText: {
    color: colors.danger,
    fontSize: 13,
  },
  retryButton: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.3)',
  },
  retryPressed: {
    opacity: 0.7,
  },
  retryButtonText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '600',
  },
  statusBanner: {
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
  },
  statusSuccess: {
    backgroundColor: 'rgba(22, 163, 74, 0.1)',
    borderColor: 'rgba(22, 163, 74, 0.3)',
  },
  statusError: {
    backgroundColor: 'rgba(185, 28, 28, 0.1)',
    borderColor: 'rgba(185, 28, 28, 0.3)',
  },
  statusText: {
    fontSize: 13,
    color: colors.text,
  },
  privacyText: {
    fontSize: 13,
    color: colors.muted,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },
  actionRowDisabled: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    opacity: 0.6,
  },
  actionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minWidth: 0,
  },
  actionText: {
    color: colors.text,
    fontWeight: '600',
  },
  actionTextDisabled: {
    color: colors.muted,
    fontWeight: '600',
  },
  actionHint: {
    color: colors.muted,
    fontSize: 12,
  },
  actionPressed: {
    opacity: 0.7,
  },
  footerActions: {
    gap: spacing.sm,
    borderRadius: radius.lg,
    padding: spacing.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.12)',
    ...shadow.card,
  },
  cancelButton: {
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.5)',
    alignItems: 'center',
  },
  cancelPressed: {
    opacity: 0.7,
  },
  cancelButtonText: {
    color: colors.text,
    fontWeight: '600',
  },
  footerSpacer: {
    height: 88,
  },
});
