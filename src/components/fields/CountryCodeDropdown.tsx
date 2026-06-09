import React, { useState } from 'react';
import { Animated, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useReservationStore } from '@store';

import DropdownField from './DropdownField';
import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';
import SearchBox from '@screens/Search/SearchBox';
import { Theme } from '@theme';

import type { CountryCode } from '../../types/reservation';

type CountryCodeDropdownProps = {
  countryCodes: CountryCode[];
  selected: CountryCode | null;
  onSelect: (code: CountryCode) => void;
  onDropdownOpen?: (bottomY: number) => void;
};

const CountryCodeDropdown = ({ countryCodes, selected, onSelect, onDropdownOpen }: CountryCodeDropdownProps) => {
  const [search, setSearch] = useState('');
  const isExpired = useReservationStore((state) => state.isExpired);

  const filtered = countryCodes.filter(
    (c) => c.name.toLowerCase().includes(search.toLowerCase()) || c.prefix.includes(search),
  );

  const expandedHeight = Math.min(filtered.length * 48 + 80, 320);

  return (
    <DropdownField
      expandedWidth={240}
      expandedHeight={expandedHeight}
      onDropdownOpen={onDropdownOpen}
      editable={!isExpired}
      expandedComponent={(close) => (
        <>
          <SearchBox
            hasBackButton={false}
            showldFocusOnMount={false}
            searchPhrase={search}
            setSearchPhrase={setSearch}
          />
          <Spacer spacing={8} />
          <ScrollView bounces={false}>
            {filtered.map((item) => (
              <Pressable
                key={item.code}
                style={({ pressed }) => [styles.optionRow, pressed && styles.optionRowPressed]}
                onPress={() => {
                  onSelect(item);
                  close();
                }}
              >
                <View style={styles.flagContainer}>
                  <Image source={{ uri: item.imageUrl }} style={styles.flag} />
                </View>
                <Spacer spacing={8} horizontal />
                <Text style={styles.optionText}>{`+${item.prefix}`}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </>
      )}
    >
      {(_isExpanded, chevronRotation) => (
        <>
          <View style={styles.flagContainer}>
            <Image source={{ uri: selected?.imageUrl ?? 'https://flagcdn.com/w80/gr.png' }} style={styles.flag} />
          </View>
          <Spacer spacing={16} horizontal />
          <Animated.View style={{ transform: [{ rotate: chevronRotation }] }}>
            <MoreIcons name="chevron-down" size={24} color={Theme.colors.darkBlue[900]} />
          </Animated.View>
        </>
      )}
    </DropdownField>
  );
};

const styles = StyleSheet.create({
  flagContainer: {
    width: 20,
    height: 20,
    borderRadius: 10,
    overflow: 'hidden',
  },
  flag: {
    width: 25,
    height: 20,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 4,
  },
  optionRowPressed: {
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
