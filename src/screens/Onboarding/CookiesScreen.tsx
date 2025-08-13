import { PrimaryButton } from '@components/buttons';
import SecondaryButton from '@components/buttons/SecondaryButton';
import Divider from '@components/Divider';
import Spacer from '@components/Spacer';
import { Theme } from '@theme';
import { useT } from '@transifex/react';
import { FlatList, ScrollView, SectionList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import CookiesExpandable from './CookiesExpandable';
import { useCallback, useEffect, useState } from 'react';
import { COOKIE_TYPE, COOKIES } from '../../constants/onboarding';
import { useUserStore } from '@store';

type Cookie = { placeholder1: string; placeholder2: string; placeholder3: string };

const CookiesScreen = ({ navigation }) => {
  const t = useT();
  const insets = useSafeAreaInsets();
  const [cookieSettingsVisible, setCookieSettingsVisible] = useState(false);
  const { hasAcceptedCookies, setHasAcceptedCookies } = useUserStore();

  useEffect(() => {
    if (hasAcceptedCookies) {
      navigation.navigate('OnboardingScreen');
    }
  }, [hasAcceptedCookies]);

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
    <ScrollView
      style={[styles.container, { paddingTop: insets.top }]}
      contentContainerStyle={styles.scrollview}
    >
      <View style={{ flexGrow: 1 }}>
        <Spacer spacing={24} />
        <Text style={styles.header}>
          {t(
            'Χρησιμοποιούμε cookies ώστε να εξασφαλίσουμε για εσάς μια κορυφαία εμπειρία πλοήγησης στην ιστοσελίδα μας.',
          )}
        </Text>
        <Spacer spacing={16} />
        <Text style={styles.subtitle}>
          {t(
            'Κάνουμε χρήση cookies με σκοπό την εξατομίκευση του περιεχομένου και των διαφημίσεων, την παροχή λειτουργιών μέσων κοινωνικής δικτύωσης και την ανάλυση της επισκεψιμότητας των ιστοσελίδων μας. Σας δίνεται η δυνατότητα για "Απόρριψη όλων" των μη απαραίτητων cookies, εάν δεν συμφωνείτε με τη χρήση τους, ή μπορείτε να ορίσετε τις δικές σας προτιμήσεις, κάνοντας κλικ στο "Ρυθμίσεις cookies". Διαφορετικά, εάν συμφωνείτε με τη χρήση των cookies, παρακαλούμε όπως επιλέξετε "Αποδοχή όλων".Για περισσότερες σχετικές πληροφορίες, ανατρέξτε στην πολιτική μας για τα cookies.',
          )}
        </Text>
        <Spacer spacing={8} />
      </View>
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
      <View>
        <Spacer spacing={32} />
        <PrimaryButton primaryLabel={t('Accept all')} onPress={onButtonPress} />
        <Spacer spacing={16} />
        <PrimaryButton primaryLabel={t('Only essential')} onPress={onButtonPress} />
        <Spacer spacing={16} />
        <SecondaryButton
          label={cookieSettingsVisible ? t('Accept selected') : t('Cookies settings')}
          onPress={cookieSettingsVisible ? onButtonPress : () => setCookieSettingsVisible(true)}
        />
      </View>
      <Spacer spacing={32} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: Theme.colors.white, paddingHorizontal: 16 },
  scrollview: { justifyContent: 'space-between', flexGrow: 1 },
  header: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    paddingVertical: 24,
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
});

export default CookiesScreen;
