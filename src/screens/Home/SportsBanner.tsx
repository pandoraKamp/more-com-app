import { useT } from '@transifex/react';
import FastImage from 'react-native-fast-image';
import { Dimensions, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { useUserStore } from '@store';

import { Theme } from '@theme';
import { LOGOS } from '../../constants/logos';
import { COMMON_ROUTES } from '../../constants/routes';
import Config from 'react-native-config';

type SportsBannerProps = {
  isLoading: boolean;
};

const banner_en = require('../../../assets/images/sports_en.png');
const banner_el = require('../../../assets/images/sports_el.png');

const SportsBanner = (props: SportsBannerProps) => {
  const t = useT();
  const { isLoading } = props;
  const { fontScale, selectedLanguage, selectedCountry, setCurrentUrl } = useUserStore();
  const { width: screenWidth } = Dimensions.get('window');
  const navigation = useNavigation();
  const selectedCode = selectedLanguage?.code;

  const handleNavigation = (url) => {
    setCurrentUrl(`${Config.MINI_SITE_URL}/${selectedCountry.toLowerCase()}-${selectedCode}/tickets${url}`)
    navigation.navigate(COMMON_ROUTES.EVENT_DETAILS);
  };

  return isLoading ? null : (
    <>
      <FastImage
        style={[styles.image, { width: screenWidth }]}
        source={selectedLanguage?.code === 'el' ? banner_el : banner_en}
      />
      <Text style={[styles.bannerTitle, { top: 24 + 16 * fontScale }]} numberOfLines={1}>
        {t('Games. Derbies. Sports.')}
      </Text>
      <Text style={[styles.bannerSubtitle, { top: 24 + 36 * fontScale }]} numberOfLines={2}>
        {t('Book your seat.')}
      </Text>
      <FlatList
        horizontal
        data={LOGOS.slice(0, 10)}
        keyExtractor={(_, i) => String(i)}
        style={{ position: 'absolute', top: 24 + 71 * fontScale, left: 0, right: 0 }}
        contentContainerStyle={{ paddingLeft: 16 }}
        showsHorizontalScrollIndicator={false}
        renderItem={({ index }) => (
          <View style={{ flexDirection: 'column', marginRight: 8 }}>
            <Pressable
              onPress={() => LOGOS[index].redirectUrl && handleNavigation(LOGOS[index].redirectUrl)}
            >
              <FastImage source={LOGOS[index].image} style={styles.logo} />
            </Pressable>
            <Pressable
              onPress={() =>
                LOGOS[index + 10].redirectUrl && handleNavigation(LOGOS[index + 10].redirectUrl)
              }
            >
              <FastImage source={LOGOS[index + 10].image} style={styles.logo} />
            </Pressable>
          </View>
        )}
      />
    </>
  );
};

const styles = StyleSheet.create({
  image: {
    height: 245,
    marginVertical: 24,
  },
  bannerTitle: {
    flex: 1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.white,
    fontSize: Theme.fonts.fontSize.body1,
    zIndex: 1,
    position: 'absolute',
    left: 16,
  },
  bannerSubtitle: {
    flex: 1,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.white,
    fontSize: Theme.fonts.fontSize.caption,
    zIndex: 1,
    position: 'absolute',
    left: 16,
  },
  logo: {
    width: 75,
    height: 75,
    borderRadius: 5,
    marginBottom: 8,
  },
});

export default SportsBanner;
