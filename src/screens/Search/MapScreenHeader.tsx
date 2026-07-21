import React, { memo, useCallback } from 'react';
import { useT } from '@transifex/react';
import { useNavigation } from '@react-navigation/native';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { useUserStore } from '@store';
import { IconButton } from '@components/buttons';
import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import { SEARCH_ROUTES } from '../../constants/routes';

type MapScreenHeaderProps = {
  onSearchPress: () => void;
};

const MapScreenHeader = ({ onSearchPress }: MapScreenHeaderProps) => {
  const navigation = useNavigation();
  const t = useT();
  const { fontScale } = useUserStore();

  const handleBack = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  return (
    <View style={styles.header}>
      <View style={styles.iconContainer}>
        <IconButton
          size={24}
          name="chevron-left"
          color={Theme.colors.darkBlue[900]}
          onPress={handleBack}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        />
      </View>
      <Spacer spacing={12} horizontal />
      <TouchableOpacity style={[styles.searchContainer, { height: 40 * fontScale }]} onPress={onSearchPress}>
        <MoreIcons name="search" size={24 * fontScale} color={Theme.colors.darkBlue[900]} />
        <Spacer spacing={4} horizontal />
        <Text style={styles.searchPlaceholder}>{t('Search anything ')}</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchContainer: {
    flex: 1,
    backgroundColor: Theme.colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 24,
    padding: 8,
    shadowColor: Theme.colors.black,
    shadowOffset: { height: 2, width: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 4,
  },
  iconContainer: {
    backgroundColor: Theme.colors.white,
    borderRadius: 24,
    padding: 4,
    shadowColor: Theme.colors.black,
    shadowOffset: { height: 2, width: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 4,
  },
  searchPlaceholder: {
    flex: 1,
    color: Theme.colors.darkBlue[300],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    paddingVertical: 0,
  },
});

export default memo(MapScreenHeader);
