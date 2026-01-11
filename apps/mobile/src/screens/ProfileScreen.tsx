import { MaterialIcons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { GlassSectionCard } from '../components/GlassSectionCard';
import { LabeledInput } from '../components/LabeledInput';
import { MeshBackground } from '../components/MeshBackground';
import { PrimaryButton } from '../components/PrimaryButton';
import { ProfileHeader } from '../components/ProfileHeader';
import { Screen } from '../components/Screen';
import { useAuth } from '../contexts/AuthContext';
import { useMeQuery, useUpdateMeMutation } from '../hooks/useMe';
import { colors, radius, spacing } from '../theme/tokens';
import type { User } from '../types/user';
import { formatPhoneNumber, normalizePhoneNumber } from '../utils/formatPhoneNumber';

type ProfileForm = {
  full_name: string;
  nickname: string;
  bio: string;
  country: string;
  phone_number: string;
  avatar_url: string;
  birth_date: string;
  timezone: string;
};

const countryOptions = ['Brasil', 'Portugal', 'Estados Unidos', 'Argentina', 'Chile'];

const buildForm = (profile?: User | null): ProfileForm => ({
  full_name: profile?.full_name ?? '',
  nickname: profile?.nickname ?? '',
  bio: profile?.bio ?? '',
  country: profile?.country ?? 'Brasil',
  phone_number: profile?.phone_number ?? '',
  avatar_url: profile?.avatar_url ?? '',
  birth_date: profile?.birth_date ?? '',
  timezone: profile?.timezone ?? 'America/Bahia',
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
    return 'Telefone deve conter apenas numeros, com opcional + no inicio.';
  }
  const digits = cleaned.startsWith('+') ? cleaned.slice(1) : cleaned;
  if (digits.length < 8 || digits.length > 15) {
    return 'Telefone deve ter entre 8 e 15 digitos.';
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
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  useEffect(() => {
    if (profile && !isEditing) {
      setForm(buildForm(profile));
    }
  }, [profile, isEditing]);

  const displayName = useMemo(() => getDisplayName(profile), [profile]);
  const formattedPhone = useMemo(() => formatPhoneNumber(profile?.phone_number), [profile?.phone_number]);

  const handleChange = (key: keyof ProfileForm) => (value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleCancel = () => {
    setIsEditing(false);
    setForm(buildForm(profile));
    setStatusMessage(null);
  };

  const handleSave = () => {
    setStatusMessage(null);
    const nicknameValue = form.nickname.trim();
    const bioValue = form.bio.trim();
    if (nicknameValue.length > 30) {
      setStatusMessage({ type: 'error', text: 'Apelido deve ter no maximo 30 caracteres.' });
      return;
    }
    if (bioValue.length > 240) {
      setStatusMessage({ type: 'error', text: 'Bio deve ter no maximo 240 caracteres.' });
      return;
    }
    const phoneError = validatePhoneNumber(form.phone_number.trim());
    if (phoneError) {
      setStatusMessage({ type: 'error', text: phoneError });
      return;
    }
    const payload = {
      full_name: form.full_name.trim(),
      nickname: nicknameValue,
      bio: bioValue,
      country: form.country.trim() || 'Brasil',
      phone_number: normalizePhoneNumber(form.phone_number),
      avatar_url: form.avatar_url.trim(),
      birth_date: form.birth_date.trim() || null,
      timezone: form.timezone.trim() || 'America/Bahia',
    };

    updateMutation.mutate(payload, {
      onSuccess: () => {
        setIsEditing(false);
        setStatusMessage({ type: 'success', text: 'Perfil atualizado.' });
      },
      onError: () => {
        setStatusMessage({ type: 'error', text: 'Nao foi possivel atualizar o perfil.' });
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

  return (
    <Screen
      scroll
      contentStyle={styles.container}
      gradientColors={[colors.backgroundMesh, colors.backgroundBottom]}
      refreshControl={refreshControl}
    >
      <MeshBackground />

      <View style={styles.headerRow}>
        <ProfileHeader
          name={displayName}
          avatarUrl={profile?.avatar_url}
          fallbackText={profile?.email}
        />
        <Pressable
          onPress={() => setIsEditing(true)}
          disabled={isEditing}
          accessibilityRole="button"
          accessibilityLabel="Editar perfil"
          style={({ pressed }) => [
            styles.editButton,
            pressed && !isEditing ? { transform: [{ scale: 0.98 }] } : null,
            isEditing ? styles.editButtonDisabled : null,
          ]}
        >
          <Text style={styles.editButtonText}>Editar</Text>
          <MaterialIcons name="edit" size={16} color={colors.primaryDark} />
        </Pressable>
      </View>

      {meQuery.isLoading && !profile ? (
        <GlassSectionCard title="Carregando perfil">
          <Text style={styles.helperText}>Buscando seus dados...</Text>
        </GlassSectionCard>
      ) : null}

      {meQuery.isError ? (
        <GlassSectionCard title="Nao foi possivel carregar">
          <Text style={styles.errorText}>Toque para tentar novamente.</Text>
          <Pressable
            onPress={() => meQuery.refetch()}
            style={({ pressed }) => [styles.retryButton, pressed ? { opacity: 0.7 } : null]}
            accessibilityRole="button"
            accessibilityLabel="Tentar carregar perfil novamente"
          >
            <Text style={styles.retryButtonText}>Tentar novamente</Text>
          </Pressable>
        </GlassSectionCard>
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

      <GlassSectionCard title="Informacoes pessoais" subtitle="O jeito que voce se apresenta">
        <LabeledInput
          label="Nome completo"
          value={isEditing ? form.full_name : profile?.full_name ?? ''}
          placeholder="Seu nome"
          editable={isEditing}
          onChangeText={handleChange('full_name')}
          accessibilityLabel="Nome completo"
        />
        <LabeledInput
          label="Apelido"
          value={isEditing ? form.nickname : profile?.nickname ?? ''}
          placeholder="Como voce quer ser chamado"
          editable={isEditing}
          onChangeText={handleChange('nickname')}
          maxLength={30}
          accessibilityLabel="Apelido"
        />
        <LabeledInput
          label="Bio"
          value={isEditing ? form.bio : profile?.bio ?? ''}
          placeholder="Conte um pouco sobre voce"
          editable={isEditing}
          multiline
          maxLength={240}
          onChangeText={handleChange('bio')}
          accessibilityLabel="Bio"
        />
        <View style={styles.countryField}>
          <LabeledInput
            label="Pais"
            value={isEditing ? form.country : profile?.country ?? ''}
            placeholder="Brasil"
            editable={isEditing}
            onChangeText={handleChange('country')}
            accessibilityLabel="Pais"
          />
          {isEditing ? (
            <View style={styles.countryOptions}>
              {countryOptions.map((option) => {
                const isActive = form.country === option;
                return (
                  <Pressable
                    key={option}
                    onPress={() => handleChange('country')(option)}
                    accessibilityRole="button"
                    accessibilityLabel={`Selecionar ${option}`}
                    style={[styles.countryChip, isActive ? styles.countryChipActive : null]}
                  >
                    <Text style={[styles.countryChipText, isActive ? styles.countryChipTextActive : null]}>
                      {option}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </View>
        <LabeledInput
          label="Avatar (URL)"
          value={isEditing ? form.avatar_url : profile?.avatar_url ?? ''}
          placeholder="https://"
          editable={isEditing}
          onChangeText={handleChange('avatar_url')}
          accessibilityLabel="Avatar (URL)"
        />
        <LabeledInput
          label="Data de nascimento"
          value={isEditing ? form.birth_date : profile?.birth_date ?? ''}
          placeholder="AAAA-MM-DD"
          editable={isEditing}
          onChangeText={handleChange('birth_date')}
          keyboardType="numbers-and-punctuation"
          accessibilityLabel="Data de nascimento"
        />
        {isEditing ? (
          <View style={styles.actionRow}>
            <PrimaryButton
              label={updateMutation.isPending ? 'Salvando...' : 'Salvar'}
              onPress={handleSave}
              disabled={updateMutation.isPending}
              accessibilityLabel="Salvar perfil"
              pressScale={0.98}
            />
            <Pressable
              onPress={handleCancel}
              style={({ pressed }) => [styles.cancelButton, pressed ? { opacity: 0.7 } : null]}
              accessibilityRole="button"
              accessibilityLabel="Cancelar edicao do perfil"
            >
              <Text style={styles.cancelButtonText}>Cancelar</Text>
            </Pressable>
          </View>
        ) : null}
      </GlassSectionCard>

      <GlassSectionCard title="Contato" subtitle="Como falamos com voce">
        <LabeledInput
          label="Email"
          value={profile?.email ?? ''}
          editable={isEditing}
          readOnly
          accessibilityLabel="Email"
        />
        <LabeledInput
          label="Telefone"
          value={isEditing ? form.phone_number : formattedPhone}
          placeholder="(00) 00000-0000"
          editable={isEditing}
          onChangeText={handleChange('phone_number')}
          keyboardType="phone-pad"
          accessibilityLabel="Telefone"
        />
      </GlassSectionCard>

      <GlassSectionCard title="Preferencias" subtitle="Ajustes que voce controla">
        <View style={styles.preferenceRow}>
          <View>
            <Text style={styles.preferenceLabel}>Tema</Text>
            <Text style={styles.preferenceValue}>Em breve</Text>
          </View>
          <MaterialIcons name="palette" size={18} color={colors.primary} />
        </View>
        <View style={styles.preferenceRow}>
          <View>
            <Text style={styles.preferenceLabel}>Notificacoes</Text>
            <Text style={styles.preferenceValue}>Em breve</Text>
          </View>
          <MaterialIcons name="notifications-none" size={18} color={colors.primary} />
        </View>
        <LabeledInput
          label="Fuso horario"
          value={isEditing ? form.timezone : profile?.timezone ?? ''}
          placeholder="America/Bahia"
          editable={isEditing}
          onChangeText={handleChange('timezone')}
          accessibilityLabel="Fuso horario"
        />
      </GlassSectionCard>

      <GlassSectionCard title="Privacidade" subtitle="Seus dados, suas escolhas">
        <Text style={styles.privacyText}>
          Seus dados ficam protegidos. Voce controla o que compartilha e pode ajustar tudo quando quiser.
        </Text>
        <Pressable
          onPress={signOut}
          accessibilityRole="button"
          accessibilityLabel="Sair da conta"
          style={({ pressed }) => [styles.logoutButton, pressed ? { opacity: 0.7 } : null]}
        >
          <MaterialIcons name="logout" size={18} color={colors.danger} />
          <Text style={styles.logoutButtonText}>Sair</Text>
        </Pressable>
      </GlassSectionCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
    paddingBottom: spacing.xl,
    backgroundColor: colors.backgroundMesh,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  editButtonDisabled: {
    opacity: 0.6,
  },
  editButtonText: {
    color: colors.primaryDark,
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
    borderColor: colors.border,
  },
  retryButtonText: {
    color: colors.text,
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
  countryField: {
    gap: spacing.sm,
  },
  countryOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  countryChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.3)',
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
  },
  countryChipActive: {
    backgroundColor: 'rgba(99, 102, 241, 0.18)',
    borderColor: 'rgba(99, 102, 241, 0.5)',
  },
  countryChipText: {
    fontSize: 12,
    color: colors.primaryDark,
  },
  countryChipTextActive: {
    fontWeight: '700',
  },
  actionRow: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  cancelButton: {
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.5)',
    alignItems: 'center',
  },
  cancelButtonText: {
    color: colors.text,
    fontWeight: '600',
  },
  preferenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  preferenceLabel: {
    fontSize: 13,
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  preferenceValue: {
    fontSize: 15,
    color: colors.text,
    fontWeight: '600',
  },
  privacyText: {
    fontSize: 14,
    color: colors.text,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'rgba(185, 28, 28, 0.3)',
    alignSelf: 'flex-start',
  },
  logoutButtonText: {
    color: colors.danger,
    fontWeight: '600',
  },
});
