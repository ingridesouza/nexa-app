import { MaterialIcons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { TextInput } from '../../components/Text';

import { SearchPickerModal, type PickerItem } from '../../components/SearchPickerModal';
import { SelectField } from '../../components/SelectField';
import { useColors } from '../../contexts/ThemeContext';
import brazilCities from '../../data/brazilCities.json';
import { COUNTRIES } from '../../data/countries';
import { BRAZIL_STATES, LANGUAGES } from '../../data/regions';
import type { BriefingFlow } from '../../hooks/useBriefingFlow';
import { fontFamily, spacing } from '../../theme/tokens';

type Picker = 'country' | 'language' | 'state' | 'city';

const citiesByState: Record<string, string[]> = brazilCities;

const flag = (source: (typeof COUNTRIES)[number]['flag']) => (
  <Image source={source} style={styles.flag} resizeMode="contain" />
);

export function LocationStep({ flow }: { flow: BriefingFlow }) {
  const colors = useColors();
  const [picker, setPicker] = useState<Picker | null>(null);
  const country = COUNTRIES.find((item) => item.code === flow.countryCode) ?? COUNTRIES[0];
  const isBrazil = country.code === 'br';

  const pickers: Record<
    Picker,
    { title: string; selected: string; items: () => PickerItem[]; onSelect: (key: string) => void }
  > = {
    country: {
      title: 'País',
      selected: flow.countryCode,
      items: () => COUNTRIES.map((c) => ({ key: c.code, label: c.name, leading: flag(c.flag) })),
      onSelect: flow.setCountry,
    },
    language: {
      title: 'Idioma do app',
      selected: flow.language,
      items: () =>
        LANGUAGES.map((l) => ({
          key: l.code,
          label: l.name,
          disabled: !l.available,
          note: l.available ? undefined : 'Em breve',
        })),
      onSelect: flow.setLanguage,
    },
    state: {
      title: 'Estado',
      selected: flow.state,
      items: () => BRAZIL_STATES.map((s) => ({ key: s.uf, label: s.name })),
      onSelect: flow.setState,
    },
    city: {
      title: 'Cidade',
      selected: flow.city,
      items: () => (citiesByState[flow.state] ?? []).map((name) => ({ key: name, label: name })),
      onSelect: flow.setCity,
    },
  };
  const active = picker ? pickers[picker] : null;

  return (
    <View style={styles.list}>
      <SelectField label="País" value={country.name} leading={flag(country.flag)} onPress={() => setPicker('country')} />

      {isBrazil ? (
        <>
          <SelectField
            label="Estado"
            value={BRAZIL_STATES.find((s) => s.uf === flow.state)?.name}
            placeholder="Escolha o estado"
            leading={<MaterialIcons name="map" size={24} color={colors.primary} />}
            onPress={() => setPicker('state')}
          />
          <SelectField
            label="Cidade"
            value={flow.city}
            placeholder={flow.state ? 'Escolha a cidade' : 'Primeiro, o estado'}
            leading={<MaterialIcons name="location-city" size={24} color={colors.primary} />}
            disabled={!flow.state}
            onPress={() => setPicker('city')}
          />
        </>
      ) : (
        <TextInput
          style={[styles.cityInput, { color: colors.text, borderColor: colors.border }]}
          placeholder="Sua cidade"
          placeholderTextColor={colors.muted}
          value={flow.city}
          onChangeText={flow.setCity}
          maxLength={100}
          accessibilityLabel="Cidade"
        />
      )}

      <SelectField
        label="Idioma do app"
        value={LANGUAGES.find((l) => l.code === flow.language)?.name}
        leading={<MaterialIcons name="translate" size={24} color={colors.primary} />}
        onPress={() => setPicker('language')}
      />

      {active ? (
        <SearchPickerModal
          visible
          title={active.title}
          items={active.items()}
          selectedKey={active.selected}
          searchable={picker !== 'language'}
          onSelect={active.onSelect}
          onClose={() => setPicker(null)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.sm,
  },
  flag: {
    width: 28,
    height: 20,
  },
  cityInput: {
    fontFamily: fontFamily.body,
    fontSize: 16,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
  },
});
