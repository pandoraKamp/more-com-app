import React, { useRef, useState } from 'react';
import { Image, Keyboard, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useReservationStore } from '@store';

import BottomSheet, { BottomSheetRef } from '@components/BottomSheet';
import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';
import { Theme } from '@theme';
import { useT } from '@transifex/react';

const GREEK_FLAG = 'https://flagcdn.com/w80/gr.png';

const SearchInput = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => {
  const t = useT();
  return (
    <View style={searchStyles.container}>
      <MoreIcons name="search" size={24} color={Theme.colors.darkBlue[900]} />
      {Platform.OS === 'ios' ? <Spacer spacing={4} horizontal /> : null}
      <TextInput
        style={searchStyles.input}
        placeholder={t('Search')}
        placeholderTextColor={Theme.colors.darkBlue[300]}
        value={value}
        onChangeText={onChange}
        cursorColor={Theme.colors.purple[500]}
        selectionColor={Theme.colors.purple[500]}
        underlineColorAndroid="transparent"
      />
      {value.length > 0 ? (
        <Pressable onPress={() => onChange('')}>
          <MoreIcons name="cross" size={24} color={Theme.colors.darkBlue[300]} />
        </Pressable>
      ) : null}
    </View>
  );
};

const searchStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderColor: Theme.colors.darkBlue[300],
    borderWidth: 1,
    borderRadius: 24,
    paddingHorizontal: 12,
    paddingVertical: 4,
    height: 40,
  },
  input: {
    flex: 1,
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    ...(Platform.OS === 'android' && {
      paddingVertical: 0,
      textAlignVertical: 'center' as const,
      includeFontPadding: false,
    }),
  },
});

import type { CountryCode } from '../../types/reservation';

type CountryCodeDropdownProps = {
  title?: string;
  countryCodes: CountryCode[];
  selected: CountryCode | null;
  onSelect: (code: CountryCode) => void;
};

const CountryCodeDropdown = ({ title, countryCodes, selected, onSelect }: CountryCodeDropdownProps) => {
  const [search, setSearch] = useState('');
  const isExpired = useReservationStore((state) => state.isExpired);
  const bottomSheetRef = useRef<BottomSheetRef>(null);
  const selectedFlagUrl = selected?.imageUrl ?? GREEK_FLAG;
  const filtered = countryCodes.filter(
    (c) => c.name.toLowerCase().includes(search.toLowerCase()) || c.prefix.includes(search),
  );

  const handlePress = () => {
    if (isExpired) return;
    Keyboard.dismiss();
    bottomSheetRef.current?.show();
  };

  return (
    <View>
      <Pressable style={[styles.trigger, isExpired && styles.triggerDisabled]} onPress={handlePress}>
        <View style={styles.flagContainer}>
          <Image
            source={{ uri: selectedFlagUrl }}
            style={selectedFlagUrl === GREEK_FLAG ? styles.greekFlag : styles.flag}
          />
        </View>
        <Spacer spacing={16} horizontal />
        <MoreIcons name="chevron-down" size={24} color={Theme.colors.darkBlue[900]} />
      </Pressable>
      <BottomSheet
        ref={bottomSheetRef}
        scrollable
        title={title}
        enableDynamicSizing={false}
        stickyHeader={
          <>
            <Spacer spacing={16} />
            <SearchInput value={search} onChange={setSearch} />
            <Spacer spacing={16} />
          </>
        }
      >
        {filtered.map((item) => {
          const isSelected = item?.code === selected?.code;
          return (
            <Pressable
              key={item.code}
              style={styles.optionRow}
              onPress={() => {
                onSelect(item);
                bottomSheetRef.current?.hide();
              }}
            >
              {({ pressed }) => (
                <>
                  <View style={styles.flagContainer}>
                    <Image
                      source={{ uri: item.imageUrl }}
                      style={item.imageUrl === GREEK_FLAG ? styles.greekFlag : styles.flag}
                    />
                  </View>
                  <Spacer spacing={8} horizontal />
                  <View style={[styles.optionLabel, pressed && styles.optionRowPressed, isSelected && styles.selected]}>
                    <Text style={styles.optionText}>{`+${item.prefix}`}</Text>
                  </View>
                </>
              )}
            </Pressable>
          );
        })}
      </BottomSheet>
    </View>
  );
};

const styles = StyleSheet.create({
  trigger: {
    height: 48,
    borderWidth: 1,
    borderColor: Theme.colors.darkBlue[300],
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    backgroundColor: Theme.colors.white,
  },
  triggerDisabled: {
    backgroundColor: Theme.colors.grey[200],
    borderColor: Theme.colors.grey[600],
  },
  flagContainer: {
    width: 21,
    height: 21,
    borderRadius: 10,
    overflow: 'hidden',
  },
  flag: {
    width: 21,
    height: 21,
  },
  greekFlag: {
    width: 26,
    height: 21,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  optionLabel: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 4,
    height: 40,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  optionRowPressed: {
    backgroundColor: '#FAF8FD',
  },
  selected: {
    backgroundColor: Theme.colors.purple[50],
  },
  optionText: {
    flex: 1,
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body1,
  },
});

export default CountryCodeDropdown;
