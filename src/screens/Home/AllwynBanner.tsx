import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Animated, Dimensions, Easing, Image, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import { GestureDetector } from 'react-native-gesture-handler';

import { useUserStore } from '@store';

import { Theme } from '@theme';
import { COMMON_ROUTES } from '../../constants/routes';
import { logBannerClick, logBannerView } from '../../helpers/analyticsHelper';
import {
  ALLWYN_BANNER_NAME,
  ALLWYN_COLORS,
  ALLWYN_DESIGN_WIDTH,
  ALLWYN_FEELING_KEYS,
  ALLWYN_SECTION_NAME,
  ICON_BOB_DISTANCE,
  ICON_BOB_DURATION,
  REEL_BASE,
  REEL_COPIES,
  REEL_FADE_BOTTOM_START,
  REEL_FADE_TOP,
  REEL_FEELINGS,
  REEL_WINDOW,
} from '../../constants/allwynBanner';
import { buildAllwynLandingUrl } from './helpers/allwynBannerHelpers';
import { useAllwynReel } from './hooks/useAllwynReel';

type AllwynBannerProps = {
  isLoading: boolean;
  // the banner scrolls its own feelings: the screen must not scroll while it is touched
  onScrollLock?: (locked: boolean) => void;
};

const icon = require('../../../assets/images/allwyn_feelings_3d.png');
const logo = require('../../../assets/images/allwyn_logo_white.png');

const AllwynBanner = (props: AllwynBannerProps) => {
  const { isLoading, onScrollLock } = props;
  const navigation = useNavigation();
  const isFocused = useIsFocused();
  const { selectedLanguage, selectedCountry, setCurrentUrl } = useUserStore();
  const t = useT();
  const scale = Dimensions.get('window').width / ALLWYN_DESIGN_WIDTH;
  const styles = useMemo(() => createStyles(scale), [scale]);

  const feelings = useMemo(() => [t('curiosity'), t('anticipation'), t('joy'), t('surprise')], [t]);
  const reelItems = useMemo(
    () => Array.from({ length: REEL_FEELINGS * REEL_COPIES }, (_, index) => feelings[index % REEL_FEELINGS]),
    [feelings],
  );

  // opens the landing page of a feeling in the web view
  const openLanding = useCallback(
    (feelingIndex: number) => {
      const url = buildAllwynLandingUrl(selectedCountry, selectedLanguage?.code, feelingIndex);
      // emotion: the tapped feeling's key (curiosity, anticipation, joy, surprise), the same in every language
      logBannerClick(ALLWYN_BANNER_NAME, ALLWYN_SECTION_NAME, url, { emotion: ALLWYN_FEELING_KEYS[feelingIndex] });
      setCurrentUrl(url);
      navigation.navigate(COMMON_ROUTES.WEB_PAGE as never);
    },
    [navigation, selectedCountry, selectedLanguage?.code, setCurrentUrl],
  );

  // banner_view when the banner comes into view on Home (once per session, see bannerViewDedupe)
  const handleVisible = useCallback(() => {
    if (isFocused) logBannerView(ALLWYN_BANNER_NAME, ALLWYN_SECTION_NAME, 0);
  }, [isFocused]);

  const { bannerRef, onBannerLayout, gesture, translateY, selectedFeeling, tappedFeeling } = useAllwynReel({
    scale,
    enabled: !isLoading,
    onOpenFeeling: openLanding,
    onVisible: handleVisible,
    onScrollLock,
  });

  // the icon floats up and down
  const bob = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const timing = (toValue: number) =>
      Animated.timing(bob, {
        toValue,
        duration: ICON_BOB_DURATION,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      });
    const loop = Animated.loop(Animated.sequence([timing(1), timing(0)]));
    loop.start();
    return () => loop.stop();
  }, [bob]);

  if (isLoading) return null;

  const bobY = bob.interpolate({ inputRange: [0, 1], outputRange: [0, -ICON_BOB_DISTANCE * scale] });

  return (
    <View ref={bannerRef} collapsable={false} style={styles.banner} onLayout={onBannerLayout}>
      <View style={styles.header}>
        <Text style={styles.kicker}>{t('Home of all feelings')}</Text>
        <Image source={logo} style={styles.logo} resizeMode="contain" />
      </View>
      <Text style={styles.subtitle}>
        {t('Choose a feeling. Discover the shows. A reserved seat is waiting for you.')}
      </Text>

      <View style={styles.spinner}>
        <View style={styles.feelColumn}>
          <Text style={styles.feel} numberOfLines={1}>
            {t('I feel')}
          </Text>
          <Animated.Image source={icon} style={[styles.icon, { transform: [{ translateY: bobY }] }]} />
        </View>
        <GestureDetector gesture={gesture}>
          <View collapsable={false} style={styles.window}>
            <Animated.View style={[styles.reel, { transform: [{ translateY }] }]}>
              {reelItems.map((feeling, index) => {
                // every copy of the selected feeling is highlighted; only the one in the middle row is visible
                const feelingIndex = index % REEL_FEELINGS;
                const isSelected = feelingIndex === selectedFeeling;
                return (
                  <View
                    key={index}
                    style={[
                      styles.pill,
                      isSelected && styles.pillSelected,
                      tappedFeeling === feelingIndex && styles.pillTapped,
                    ]}
                  >
                    <Text style={styles.pillText} numberOfLines={1} adjustsFontSizeToFit>
                      {feeling}
                    </Text>
                  </View>
                );
              })}
            </Animated.View>
            {/* the rows above come in through a short fade, the row below fades out */}
            <LinearGradient
              pointerEvents="none"
              colors={[ALLWYN_COLORS.blue, ALLWYN_COLORS.blue, ALLWYN_COLORS.blueTransparent]}
              locations={[0, 0.3, 1]}
              style={styles.fadeTop}
            />
            <LinearGradient
              pointerEvents="none"
              colors={[ALLWYN_COLORS.blueTransparent, ALLWYN_COLORS.blue, ALLWYN_COLORS.blue]}
              locations={[0, 0.8, 1]}
              style={styles.fadeBottom}
            />
          </View>
        </GestureDetector>
      </View>
    </View>
  );
};

const createStyles = (scale: number) => {
  const s = (value: number) => value * scale;
  return StyleSheet.create({
    banner: {
      width: s(ALLWYN_DESIGN_WIDTH),
      marginTop: 8, // 16 under the carousel dots + 8 = 24
      marginBottom: 20, // + the title's line spacing = 24 to the «Popular» title, the same as above
      paddingTop: s(18),
      paddingBottom: s(18),
      backgroundColor: ALLWYN_COLORS.blue,
      overflow: 'hidden',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingLeft: s(30),
      paddingRight: s(24),
    },
    kicker: {
      flex: 1,
      fontFamily: Theme.fonts.fontFamily.italic,
      fontSize: s(22.3),
      lineHeight: s(32),
      color: ALLWYN_COLORS.teal,
      fontStyle: 'italic',
    },
    subtitle: {
      marginTop: s(14), // a little room under the Allwyn logo
      paddingHorizontal: s(30),
      fontFamily: Theme.fonts.fontFamily.semibold,
      fontSize: s(25),
      lineHeight: s(30),
      color: Theme.colors.white,
    },
    feelColumn: {
      alignItems: 'center',
      marginRight: s(18),
    },
    icon: {
      marginTop: s(6),
      height: s(130),
      width: s(130 * (505 / 700)),
    },
    spinner: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      marginTop: s(16), // breathing room between the text and the feelings
      paddingHorizontal: s(30),
    },
    feel: {
      marginTop: s(REEL_BASE + 6 + 30 - 28), // centred on the selected feeling
      fontFamily: Theme.fonts.fontFamily.extrabold,
      fontSize: s(46),
      lineHeight: s(56),
      color: Theme.colors.white,
    },
    window: {
      flex: 1,
      height: s(REEL_WINDOW),
      marginHorizontal: s(-24), // room for the selected pill's shadow
      overflow: 'hidden',
    },
    reel: {
      position: 'absolute',
      top: 0,
      left: s(24),
      right: s(24),
    },
    pill: {
      height: s(60),
      marginVertical: s(6),
      paddingHorizontal: s(16),
      borderRadius: 999,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: ALLWYN_COLORS.pill,
      borderWidth: s(2),
      borderColor: ALLWYN_COLORS.pillBorder,
    },
    pillSelected: {
      backgroundColor: ALLWYN_COLORS.teal,
      borderColor: ALLWYN_COLORS.teal,
      shadowColor: ALLWYN_COLORS.pillShadow,
      shadowOffset: { width: 0, height: s(8) },
      shadowOpacity: 0.28,
      shadowRadius: s(9),
      elevation: 6,
    },
    pillTapped: {
      transform: [{ scale: 0.96 }],
    },
    pillText: {
      fontFamily: Theme.fonts.fontFamily.extrabold,
      fontSize: s(27),
      color: Theme.colors.white,
    },
    fadeTop: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: s(REEL_FADE_TOP),
    },
    fadeBottom: {
      position: 'absolute',
      top: s(REEL_FADE_BOTTOM_START),
      left: 0,
      right: 0,
      bottom: 0,
    },
    logo: {
      marginLeft: s(16),
      height: s(34),
      width: s(34 * (547 / 144)),
    },
  });
};

export default AllwynBanner;
