import React, { useRef } from 'react';
import { StyleSheet, TextInput, TextInputProps, View } from 'react-native';
import { useT } from '@transifex/react';

import { useUserStore } from '@store';

import { IconButton } from '@components/buttons';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';

export default function SearchHeader(props: TextInputProps) {
  const t = useT();
  const inputRef = useRef<TextInput>(null);
  const fontScale = useUserStore((state) => state.fontScale);
  
  const clearInput = () => {
    inputRef.current?.clear();
    props.onChangeText && props.onChangeText('');
  };

  return (
    <View style={styles.container}>
      <View style={styles.inputContainer}>
        <MoreIcons name="search" size={24 * fontScale} color={Theme.colors.darkBlue[900]} style={styles.searchIcon} />
        <TextInput
          ref={inputRef}
          placeholder={t('Search')}
          placeholderTextColor={Theme.colors.darkBlue[300]}
          style={styles.input}
          {...props}
          cursorColor={Theme.colors.purple[500]}
          selectionColor={Theme.colors.purple[500]}
        />
      </View>
      {props.value?.length > 0 ? (
        <View style={styles.clearIconContainer}>
          <IconButton name="cross" size={20} color="black" onPress={clearInput} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flex: 1,
    borderRadius: 24,
    borderColor: Theme.colors.darkBlue[300],
    borderWidth: 1,
    paddingHorizontal: 8,
    height: 40,
    alignItems: 'center',
  },
  inputContainer: {
    flexDirection: 'row',
    flex: 1,
  },
  searchIcon: {
    paddingVertical: 8,
  },
  input: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    flex: 1,
    height: 40,
    lineHeight: 16,
  },
  clearIconContainer: {
    paddingVertical: 4,
    paddingLeft: 4,
  },
});
