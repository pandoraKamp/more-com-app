import { useMemo } from 'react';
import Config from 'react-native-config';
import { useT } from '@transifex/react';
import FastImage from 'react-native-fast-image';
import { Dimensions, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { useEventStore, useUserStore } from '@store';

import { Theme } from '@theme';
import { LOGOS } from '../../constants/logos';
import { COMMON_ROUTES } from '../../constants/routes';

type SportsBannerProps = {
  isLoading: boolean;
};

const banner_en = require('../../../assets/images/sports_en.png');
const banner_el = require('../../../assets/images/sports_el.png');

const SportsBanner = (props: SportsBannerProps) => {
  const t = useT();
  const { isLoading } = props;
  const { fontScale, selectedLanguage, selectedCountry, setCurrentUrl } = useUserStore();
  const setSelectedEventGroupCode = useEventStore((state) => state.setSelectedEventGroupCode);
  const { width: screenWidth } = Dimensions.get('window');
  const navigation = useNavigation();
  const selectedCode = selectedLanguage?.code;
  const styles = useMemo(() => createStyles(fontScale), [fontScale]);

  // The logos have no event group code: EventDetails resolves the team page's URL (/tickets/sports/<team>/)
  // to its code via getcode. Clearing the selected code makes it do so instead of showing the last opened event.
  const handleNavigation = (url: string) => {
    const path = url.endsWith('/') ? url : `${url}/`;
    setCurrentUrl(`${Config.MINI_SITE_URL}/${selectedCountry.toLowerCase()}-${selectedCode}/tickets${path}`);
    setSelectedEventGroupCode(null);
    navigation.navigate(COMMON_ROUTES.EVENT_DETAILS);
  };

  return isLoading ? null : (
    <>
      <FastImage
        style={[styles.image, { width: screenWidth }]}
        source={selectedLanguage?.code === 'el' ? banner_el : banner_en}
      />
      <Text style={styles.bannerTitle} numberOfLines={1}>
        {t('Games. Derbies. Sports.')}
      </Text>
      <Text style={styles.bannerSubtitle} numberOfLines={2}>
        {t('Book your seat.')}
      </Text>
      <FlatList
        horizontal
        data={LOGOS.slice(0, 10)}
        keyExtractor={(_, i) => String(i)}
        style={styles.flatList}
        contentContainerStyle={{ paddingLeft: 16 }}
        showsHorizontalScrollIndicator={false}
        renderItem={({ index }) => (
          <View style={styles.tileColumn}>
            <Pressable onPress={() => LOGOS[index].redirectUrl && handleNavigation(LOGOS[index].redirectUrl)}>
              <FastImage source={LOGOS[index].image} style={styles.logo} />
            </Pressable>
            <Pressable onPress={() => LOGOS[index + 10].redirectUrl && handleNavigation(LOGOS[index + 10].redirectUrl)}>
              <FastImage source={LOGOS[index + 10].image} style={styles.logo} />
            </Pressable>
          </View>
        )}
      />
    </>
  );
};

const createStyles = (fontScale: number) =>
  StyleSheet.create({
    image: {
      marginBottom: 20,
      height: 245 * fontScale,
    },
    bannerTitle: {
      flex: 1,
      fontFamily: Theme.fonts.fontFamily.extrabold,
      color: Theme.colors.white,
      fontSize: Theme.fonts.fontSize.body1,
      zIndex: 1,
      position: 'absolute',
      left: 16,
      top: 16 * fontScale,
    },
    bannerSubtitle: {
      flex: 1,
      fontFamily: Theme.fonts.fontFamily.semibold,
      color: Theme.colors.white,
      fontSize: Theme.fonts.fontSize.caption,
      zIndex: 1,
      position: 'absolute',
      left: 16,
      top: 40 * fontScale,
    },
    flatList: { position: 'absolute', top: 71 * fontScale, left: 0, right: 0 },
    tileColumn: { flexDirection: 'column', marginRight: 8 },
    logo: {
      width: 75 * fontScale,
      height: 75 * fontScale,
      borderRadius: 5,
      marginBottom: 8,
    },
  });

export default SportsBanner;
