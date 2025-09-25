import { PrimaryButton } from '@components/buttons';
import SecondaryButton from '@components/buttons/SecondaryButton';
import Divider from '@components/Divider';
import Spacer from '@components/Spacer';
import { Theme } from '@theme';
import { useT } from '@transifex/react';
import { FlatList, View, StyleSheet, Text, ScrollView, useWindowDimensions, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import CookiesExpandable from './CookiesExpandable';
import { useCallback, useState } from 'react';
import { COOKIE_TYPE, COOKIES } from '../../constants/onboarding';
import { useUserStore } from '@store';

type Cookie = { placeholder1: string; placeholder2: string; placeholder3: string };

const Cookies = () => {
  const t = useT();
  const insets = useSafeAreaInsets();
  const { top, bottom } = insets;
  const { height } = useWindowDimensions();
  const extraHeight = Platform.OS === 'ios' ? top + bottom : top + 100;

  const [cookieSettingsVisible, setCookieSettingsVisible] = useState(false);
  const { setHasAcceptedCookies } = useUserStore();

  const onButtonPress = () => {
    setHasAcceptedCookies(true);
  };

  const renderItem = useCallback(
    ({ item }: { item: { data: Cookie[]; id: string; title: string } }) => (
      <CookiesExpandable label={item.title} selected={item.id === 'essentials'} disabled={item.id === 'essentials'}>
        {item.data.map((cookie: Cookie) => (
          <View style={styles.row} key={cookie.placeholder1}>
            <Text style={[styles.cookie_placeholder, { flex: 1 / 3 }]} numberOfLines={1}>
              {cookie.placeholder1}
            </Text>
            <Text style={[styles.cookie_placeholder, { flex: 1 / 3 }]} numberOfLines={1}>
              {cookie.placeholder2}
            </Text>
            <Text style={[styles.cookie_placeholder, { flex: 1 / 6 }]} numberOfLines={1}>
              {cookie.placeholder3}
            </Text>
          </View>
        ))}
      </CookiesExpandable>
    ),
    [],
  );

  return (
    <View style={[styles.containerWrapper, { maxHeight: height - extraHeight }]}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <Spacer spacing={36} />
        <Text style={styles.header}>
          {t('We use cookies to ensure you have a top-notch browsing experience on our website.')}
        </Text>
        <Spacer spacing={16} />
        <Text style={styles.subtitle}>
          {t(
            'We use cookies to personalize content and ads, provide social media features, and analyze traffic on our website. You have the option to “Reject All” non-essential cookies if you do not agree to their use, or you can set your own preferences by clicking on “Cookie Settings.” Otherwise, if you agree to the use of cookies, please select “Accept All.” For more information, please refer to our Cookie Policy.',
          )}
        </Text>
        <Spacer spacing={8} />
        {cookieSettingsVisible ? (
          <View>
            <Spacer spacing={12} />
            <Divider />
            <FlatList
              data={[
                {
                  id: COOKIE_TYPE.ESSENTIALS,
                  title: t('Essential'),
                  data: COOKIES[COOKIE_TYPE.ESSENTIALS],
                },
                {
                  id: COOKIE_TYPE.PREFERENCES,
                  title: t('Preferences'),
                  data: COOKIES[COOKIE_TYPE.PREFERENCES],
                },
                {
                  id: COOKIE_TYPE.STATISTICS,
                  title: t('Statistics'),
                  data: COOKIES[COOKIE_TYPE.STATISTICS],
                },
                {
                  id: COOKIE_TYPE.MARKETING,
                  title: t('Marketing'),
                  data: COOKIES[COOKIE_TYPE.MARKETING],
                },
              ]}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
              renderItem={renderItem}
            />
          </View>
        ) : null}
      </ScrollView>
      <View style={styles.buttonContainer}>
        <Spacer spacing={32} />
        <PrimaryButton primaryLabel={t('Allow all')} onPress={onButtonPress} />
        <Spacer spacing={16} />
        <SecondaryButton
          label={cookieSettingsVisible ? t('Accept selected') : t('Cookies settings')}
          onPress={cookieSettingsVisible ? onButtonPress : () => setCookieSettingsVisible(true)}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  containerWrapper: {
    backgroundColor: Theme.colors.white,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    overflow: 'hidden',
  },
  container: {
    backgroundColor: Theme.colors.white,
    paddingHorizontal: 16,
  },
  header: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
  },
  subtitle: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
    lineHeight: 18,
  },
  cookie_placeholder: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
    lineHeight: 24,
    paddingVertical: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  buttonContainer: {
    paddingHorizontal: 16,
  },
});

export default Cookies;
