import { Dimensions, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useT } from '@transifex/react';
import { useNavigation } from '@react-navigation/native';

import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import { useEventStore, useUserStore } from '@store';

type HomeBannerProps = {
  isLoading: boolean;
  onCountryPress?: () => void;
};

const HomeBanner = (props: HomeBannerProps) => {
  const t = useT();
  const { isLoading, onCountryPress } = props;
  const { selectedCountry } = useUserStore();
  const { width: screenWidth } = Dimensions.get('window');
  const bannerImage = require('../../../assets/images/banner.png');
  const HORIZONTAL_SPACING = 16;
  const navigation = useNavigation();
  const { setSelectedCategory } = useEventStore();

  const handleNavigation = () => {
    navigation.navigate('SearchStack', { screen: 'ExploreScreen', params: { redirectUrl: 'Home' } });
    setSelectedCategory('all');
  };

  return isLoading ? null : (
    <View style={{ flex: 1, paddingHorizontal: HORIZONTAL_SPACING }}>
      <Spacer spacing={24} />
      <Image source={bannerImage} style={{ width: screenWidth - 2 * HORIZONTAL_SPACING, borderRadius: 8 }} />
      <Text
        style={[
          styles.bannerTitle,
          {
            left: 2 * HORIZONTAL_SPACING,
            top: 24 + HORIZONTAL_SPACING,
          },
        ]}
      >
        {t('Looking for something else?')}
      </Text>
      <Text
        style={[
          styles.bannerSubtitle,
          {
            top: 24 + HORIZONTAL_SPACING * 2 + 4,
            left: 2 * HORIZONTAL_SPACING,
            width: screenWidth - 4 * HORIZONTAL_SPACING,
          },
        ]}
      >
        {selectedCountry === 'GR'
          ? t('Descover all kinds of categories with just one click!')
          : t('Explore other countries and discover what’s on!')}
      </Text>
      <TouchableOpacity onPress={selectedCountry === 'GR' ? handleNavigation : onCountryPress} activeOpacity={0.7}>
        <Text
          style={[
            styles.discoverEventsButton,
            {
              left: HORIZONTAL_SPACING,
              bottom: HORIZONTAL_SPACING,
            },
          ]}
        >
          {selectedCountry === 'GR' ? t('Discover events') : t('Switch country')}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  discoverEventsButton: {
    flex: 1,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.purple[500],
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 16,
    zIndex: 1,
    position: 'absolute',
  },
  bannerSubtitle: {
    flex: 1,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    zIndex: 1,
    position: 'absolute',
  },
  bannerTitle: {
    flex: 1,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body1,
    zIndex: 1,
    position: 'absolute',
  },
});

export default HomeBanner;
