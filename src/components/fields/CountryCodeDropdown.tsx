import React, { useState } from 'react';
import { Animated, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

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

  const filtered = countryCodes.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.prefix.includes(search),
  );

  const expandedHeight = Math.min(filtered.length * 48 + 80, 320);

  return (
    <DropdownField
      expandedWidth={240}
      expandedHeight={expandedHeight}
      onDropdownOpen={onDropdownOpen}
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
                <Image source={{ uri: item.imageUrl }} style={styles.flag} />
                <Spacer spacing={8} horizontal />
                <Text style={styles.optionText}>{`+${item.prefix}`}</Text>
                {selected?.code === item.code ? (
                  <MoreIcons name="check" size={18} color={Theme.colors.purple[500]} />
                ) : null}
              </Pressable>
            ))}
          </ScrollView>
        </>
      )}
    >
      {(_isExpanded, chevronRotation) => (
        <>
          <Image
            source={{ uri: selected?.imageUrl ?? 'https://flagcdn.com/w20/gr.png' }}
            style={styles.flag}
          />
          <Spacer spacing={6} horizontal />
          <Text style={styles.prefixText}>{selected ? `+${selected.prefix}` : '+30'}</Text>
          <Spacer spacing={4} horizontal />
          <Animated.View style={{ transform: [{ rotate: chevronRotation }] }}>
            <MoreIcons name="chevron-down" size={24} color={Theme.colors.darkBlue[900]} />
          </Animated.View>
        </>
      )}
    </DropdownField>
  );
};

const styles = StyleSheet.create({
  flag: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  prefixText: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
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
