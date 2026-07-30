import { Dimensions, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useT } from '@transifex/react';
import { useNavigation } from '@react-navigation/native';

import { Theme } from '@theme';
import { useEventStore, useUserStore } from '@store';
import LottieView from 'lottie-react-native';
import { SEARCH_ROUTES } from '../../constants/routes';

type HomeBannerProps = {
  isLoading: boolean;
  onCountryPress?: () => void;
};

const gradient = require('../../../assets/animations/Banner_gradient_animation.json');

const HomeBanner = (props: HomeBannerProps) => {
  const t = useT();
  const { isLoading, onCountryPress } = props;
  const { fontScale, selectedCountry } = useUserStore();
  const { width: screenWidth } = Dimensions.get('window');
  const HORIZONTAL_SPACING = 16;
  const navigation = useNavigation();
  const { setSelectedCategory } = useEventStore();
  const handleNavigation = () => {
    setSelectedCategory('all');
    (navigation as any).navigate(SEARCH_ROUTES.EXPLORE_SCREEN);
  };

  return isLoading ? null : (
    <TouchableOpacity
      onPress={selectedCountry === 'GR' ? handleNavigation : onCountryPress}
      activeOpacity={0.7}
      style={[styles.container, { maxWidth: screenWidth - 32, height: 128 * fontScale }]}
    >
      <LottieView source={gradient} autoPlay loop resizeMode="cover" style={styles.animation} />
      <View style={styles.animationContainer}>
        <Text style={styles.bannerTitle} numberOfLines={1}>
          {t('Looking for something else?')}
        </Text>
        <Text style={[styles.bannerSubtitle, { top: 26 * fontScale }]} numberOfLines={2}>
          {selectedCountry === 'GR'
            ? t('Discover all kinds of categories with just one click!')
            : t('Explore other countries and discover what’s on!')}
        </Text>
        <View style={{ top: 110 * fontScale }}>
          <Text
            style={[
              styles.discoverEventsButton,
              {
                bottom: HORIZONTAL_SPACING,
              },
            ]}
            numberOfLines={1}
          >
            {selectedCountry === 'GR' ? t('Discover events') : t('Switch country')}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 8,
    overflow: 'hidden',
    width: '100%',
    left: 16,
    marginBottom: 24,
  },
  animationContainer: { position: 'absolute', top: 16, left: 16, right: 32 },
  animation: {
    width: '100%',
    height: '100%',
  },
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
