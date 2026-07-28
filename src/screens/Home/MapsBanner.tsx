import { Dimensions, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useT } from '@transifex/react';
import { useNavigation } from '@react-navigation/native';
import { forwardRef, useRef } from 'react';
import LottieView from 'lottie-react-native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';

import { useUserStore } from '@store';

import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import { SEARCH_ROUTES } from '../../constants/routes';

type MapsBannerProps = {
  isLoading: boolean;
  onCountryPress?: () => void;
};

const gradient = require('../../../assets/animations/map_banner.json');

const MapsBanner = forwardRef((props: MapsBannerProps, ref) => {
  const t = useT();
  const { isLoading } = props;
  const { width: screenWidth } = Dimensions.get('window');
  const HORIZONTAL_SPACING = 16;
  const navigation = useNavigation();
  const tabBarHeight = useBottomTabBarHeight();
  const { fontScale, isHuaweiDevice } = useUserStore();

  const containerRef = useRef<View>(null);

  const handleNavigation = () => {
    (navigation as any).navigate(SEARCH_ROUTES.MAP_SCREEN);
  };

  return isLoading || isHuaweiDevice ? (
    <Spacer spacing={tabBarHeight + 74} />
  ) : (
    <View ref={containerRef}>
      <TouchableOpacity
        onPress={handleNavigation}
        activeOpacity={0.7}
        style={[styles.container, { maxWidth: screenWidth - 32, maxHeight: 146 * fontScale }]}
      >
        <LottieView ref={ref} source={gradient} loop autoPlay={false} resizeMode="cover" style={styles.animation} />
        <View style={styles.animationContainer}>
          <Text style={styles.bannerTitle} numberOfLines={1}>
            {t('Discover events near you')}
          </Text>
          <Text style={[styles.bannerSubtitle, { top: 24 * fontScale }]} numberOfLines={2}>
            {t('Open the map to explore whats happening around you and never miss out again.')}
          </Text>
          <View style={{ top: 124 * fontScale }}>
            <Text
              style={[
                styles.discoverEventsButton,
                {
                  bottom: HORIZONTAL_SPACING,
                },
              ]}
              numberOfLines={1}
            >
              {t('View on map')}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
      <Spacer spacing={tabBarHeight + 74} />
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    borderRadius: 8,
    overflow: 'hidden',
    width: '100%',
    left: 16,
  },
  animationContainer: { position: 'absolute', top: 16, left: 16, right: 32 },
  animation: {
    width: '100%',
    height: '100%',
  },
  discoverEventsButton: {
    flex: 1,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.purple[900],
    fontSize: Theme.fonts.fontSize.body2,
    zIndex: 1,
    position: 'absolute',
    backgroundColor: Theme.colors.white,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 24,
    textAlignVertical: 'center',
    includeFontPadding: false,
  },
  bannerSubtitle: {
    flex: 1,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.white,
    fontSize: Theme.fonts.fontSize.body2,
    zIndex: 1,
    position: 'absolute',
  },
  bannerTitle: {
    flex: 1,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.white,
    fontSize: Theme.fonts.fontSize.body1,
    zIndex: 1,
    position: 'absolute',
  },
});

export default MapsBanner;
