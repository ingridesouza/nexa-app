import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';

import { ProfileSummary } from '../components/insights/ProfileSummary';
import { LabeledField } from '../components/LabeledField';
import { PageHeader } from '../components/PageHeader';
import { PrimaryButton } from '../components/PrimaryButton';
import { ProfileHeader } from '../components/ProfileHeader';
import { Screen } from '../components/Screen';
import { SectionCard } from '../components/SectionCard';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useMeQuery, useUpdateMeMutation } from '../hooks/useMe';
import type { AppStackParamList } from '../navigation/AppStack';
import { radius, shadow, spacing, withAlpha } from '../theme/tokens';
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
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const { user, signOut, isLoading } = useAuth();
  const { isDark, mode, setMode, colors } = useTheme();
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

  const handleDarkModeToggle = (value: boolean) => {
    setMode(value ? 'dark' : 'light');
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
      refreshControl={refreshControl}
    >
      <PageHeader title="Perfil" />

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
            { borderColor: `${colors.primary}40`, backgroundColor: colors.surface },
            pressed && !isEditing ? styles.editButtonPressed : null,
            isEditing ? styles.editButtonDisabled : null,
          ]}
        >
          <MaterialIcons name="edit" size={16} color={colors.primary} />
          <Text style={[styles.editButtonText, { color: colors.primary }]}>
            {isEditing ? 'Editando' : 'Editar'}
          </Text>
        </Pressable>
      </View>

      {meQuery.isLoading && !profile ? (
        <SectionCard title="Carregando perfil" subtitle="Isso leva só alguns segundos.">
          <Text style={[styles.helperText, { color: colors.muted }]}>Carregando seu perfil...</Text>
        </SectionCard>
      ) : null}

      {meQuery.isError ? (
        <SectionCard title="Não foi possível carregar" subtitle="Tente novamente.">
          <Text style={[styles.errorText, { color: colors.danger }]}>
            Não consegui carregar seus dados agora.
          </Text>
          <Pressable
            onPress={() => meQuery.refetch()}
            style={({ pressed }) => [
              styles.retryButton,
              { borderColor: `${colors.primary}50` },
              pressed ? styles.retryPressed : null,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Tentar carregar perfil novamente"
          >
            <Text style={[styles.retryButtonText, { color: colors.primary }]}>Tentar de novo</Text>
          </Pressable>
        </SectionCard>
      ) : null}

      {statusMessage ? (
        <View
          style={[
            styles.statusBanner,
            statusMessage.type === 'success'
              ? {
                  backgroundColor: withAlpha(colors.success, 0.1),
                  borderColor: `${colors.success}50`,
                }
              : {
                  backgroundColor: withAlpha(colors.danger, 0.1),
                  borderColor: `${colors.danger}50`,
                },
          ]}
        >
          <Text style={[styles.statusText, { color: colors.text }]}>{statusMessage.text}</Text>
        </View>
      ) : null}

      {isEditing ? null : <ProfileSummary user={profile} />}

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
        <Text style={[styles.privacyText, { color: colors.muted }]}>
          Seus dados ficam protegidos. Você controla o que preenche aqui.
        </Text>
      </SectionCard>

      <SectionCard
        title="Aparência"
        subtitle="Personalize sua experiência."
      >
        <View style={styles.themeRow}>
          <View style={styles.themeInfo}>
            <MaterialIcons
              name={isDark ? 'dark-mode' : 'light-mode'}
              size={20}
              color={colors.primary}
            />
            <View>
              <Text style={[styles.themeLabel, { color: colors.text }]}>Modo escuro</Text>
              <Text style={[styles.themeHint, { color: colors.muted }]}>
                {mode === 'dark' ? 'Ativado' : 'Desativado'}
              </Text>
            </View>
          </View>
          <Switch
            value={isDark}
            onValueChange={handleDarkModeToggle}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor={isDark ? '#fff' : '#f4f3f4'}
            ios_backgroundColor={colors.border}
          />
        </View>
      </SectionCard>

      <SectionCard
        title="Ações"
        subtitle="Controle da sua conta."
      >
        <Pressable
          onPress={() => navigation.navigate('Import')}
          accessibilityRole="button"
          accessibilityLabel="Arquivos importados"
          style={({ pressed }) => [styles.actionRow, pressed ? styles.actionPressed : null]}
        >
          <View style={styles.actionLeft}>
            <MaterialIcons name="file-upload" size={18} color={colors.primary} />
            <Text style={[styles.actionText, { color: colors.text }]}>Arquivos importados</Text>
          </View>
          <MaterialIcons name="chevron-right" size={18} color={colors.muted} />
        </Pressable>
        <Pressable
          onPress={signOut}
          accessibilityRole="button"
          accessibilityLabel="Sair da conta"
          style={({ pressed }) => [styles.actionRow, pressed ? styles.actionPressed : null]}
        >
          <View style={styles.actionLeft}>
            <MaterialIcons name="logout" size={18} color={colors.danger} />
            <Text style={[styles.actionText, { color: colors.text }]}>Sair</Text>
          </View>
          <MaterialIcons name="chevron-right" size={18} color={colors.muted} />
        </Pressable>
        <View style={styles.actionRowDisabled}>
          <View style={styles.actionLeft}>
            <MaterialIcons name="delete-outline" size={18} color={colors.muted} />
            <Text style={[styles.actionTextDisabled, { color: colors.muted }]}>Excluir conta</Text>
          </View>
          <Text style={[styles.actionHint, { color: colors.muted }]}>Em breve</Text>
        </View>
      </SectionCard>

      {showActions ? (
        <View
          style={[
            styles.footerActions,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <PrimaryButton
            label={updateMutation.isPending ? 'Salvando...' : 'Salvar'}
            onPress={handleSave}
            disabled={updateMutation.isPending}
            accessibilityLabel="Salvar perfil"
            pressScale={0.98}
          />
          <Pressable
            onPress={handleCancel}
            style={({ pressed }) => [
              styles.cancelButton,
              { borderColor: colors.border },
              pressed ? styles.cancelPressed : null,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Cancelar edição do perfil"
          >
            <Text style={[styles.cancelButtonText, { color: colors.text }]}>Cancelar</Text>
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
    borderWidth: 1,
  },
  editButtonPressed: {
    transform: [{ scale: 0.98 }],
  },
  editButtonDisabled: {
    opacity: 0.6,
  },
  editButtonText: {
    fontWeight: '600',
  },
  helperText: {
    fontSize: 13,
  },
  errorText: {
    fontSize: 13,
  },
  retryButton: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  retryPressed: {
    opacity: 0.7,
  },
  retryButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  statusBanner: {
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 13,
  },
  privacyText: {
    fontSize: 13,
  },
  themeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },
  themeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  themeLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  themeHint: {
    fontSize: 12,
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
    fontWeight: '600',
  },
  actionTextDisabled: {
    fontWeight: '600',
  },
  actionHint: {
    fontSize: 12,
  },
  actionPressed: {
    opacity: 0.7,
  },
  footerActions: {
    gap: spacing.sm,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    ...shadow.card,
  },
  cancelButton: {
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    alignItems: 'center',
  },
  cancelPressed: {
    opacity: 0.7,
  },
  cancelButtonText: {
    fontWeight: '600',
  },
  footerSpacer: {
    height: 88,
  },
});
