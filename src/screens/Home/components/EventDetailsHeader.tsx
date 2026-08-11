import React from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@components/buttons';

import { Theme } from '@theme';
import FavoriteButton from '@components/FavoriteButton';
import Spacer from '@components/Spacer';

interface EventDetailsHeaderProps {
  onBackPress: () => void;
}

const EventDetailsHeader: React.FC<EventDetailsHeaderProps> = ({ onBackPress }) => {
  const insets = useSafeAreaInsets();

  // Determine which icon to show

  return (
    <View style={[styles.header]}>
      <IconButton name={'chevron-left'} size={24} color={Theme.colors.darkBlue[900]} onPress={onBackPress} />
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <FavoriteButton />
        <Spacer spacing={16} horizontal/>
        <IconButton name={'export'} size={24} color={Theme.colors.darkBlue[900]} onPress={onBackPress} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingTop: 24,
    paddingBottom: 8,
    paddingHorizontal: 16,
    backgroundColor: Theme.colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    left: 16,
    position: 'absolute',
    zIndex: 1,
    height: 32,
    width: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white',
  },
  safeAreaCover: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 2,
  },
});

export default EventDetailsHeader;
