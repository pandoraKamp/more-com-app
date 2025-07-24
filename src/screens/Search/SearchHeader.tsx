import { memo, useCallback } from 'react';
import { useT } from '@transifex/react';
import { useFormContext } from 'react-hook-form';
import { CommonActions, useNavigation } from '@react-navigation/native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useEventStore } from '@store';

import { IconButton } from '@components/buttons';
import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';

type SearchHeaderProps = {
  fromHome?: boolean;
  onPress: () => void;
};

const SearchHeader = (props: SearchHeaderProps) => {
  const { fromHome, onPress } = props;
  const navigation = useNavigation();
  const t = useT();
  const { resetFilters } = useEventStore();
  const { reset } = useFormContext();

  const resetScreen = useCallback(() => {
    reset();
    resetFilters();
  }, []);

  const handleBack = () => {
    if (fromHome) {
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: 'HomeStack' }],
        }),
      );

      resetScreen();
    } else {
      navigation.goBack();
    }
  };

  return (
    <>
      <Spacer spacing={24} />
      <View style={styles.header}>
        <IconButton
          size={24}
          name={'chevron-left'}
          color={Theme.colors.darkBlue[900]}
          onPress={handleBack}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        />
        <Spacer spacing={12} horizontal />
        <Pressable style={styles.inputContainer} onPress={onPress}>
          <MoreIcons name="search" size={24} color={Theme.colors.darkBlue[900]} />
          <Spacer spacing={4} horizontal />
          <Text style={styles.input}>{t('Search anything ')}</Text>
        </Pressable>
      </View>
      <Spacer spacing={24} />
    </>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center' },
  inputContainer: {
    backgroundColor: Theme.colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    borderColor: Theme.colors.darkBlue[300],
    borderWidth: 1,
    borderRadius: 24,
    paddingHorizontal: 8,
    paddingVertical: 4,
    height: 32,
    width: '90%',
  },
  input: {
    flex: 1,
    color: Theme.colors.darkBlue[300],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    paddingVertical: 0,
  },
});

export default memo(SearchHeader, (prev, next) => prev.onPress === next.onPress && prev.fromHome === next.fromHome);
