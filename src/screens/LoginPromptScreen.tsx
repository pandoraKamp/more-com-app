import React from 'react';
import { View, Text, StyleSheet, Image, Platform } from 'react-native';
import { useT } from '@transifex/react';
import { useFocusEffect } from '@react-navigation/native';
import Intercom, { Visibility } from '@intercom/intercom-react-native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';

import { useAuthStore } from '@store';

import { PrimaryButton } from '@components/buttons';
import Container from '@components/Container';
import Spacer from '@components/Spacer';
import ProfileHeader from './Profile/ProfileHeader';

import { Theme } from '@theme';

const LoginPromptScreen = ({tabName}) => {
  const t = useT();
  const { login } = useAuthStore();
  const tabBarHeight = useBottomTabBarHeight();

  useFocusEffect(() => {
    Intercom.setLauncherVisibility(Visibility.VISIBLE);
    Intercom.setBottomPadding(Platform.OS === 'ios' ? 40 : tabBarHeight + 120);
  });
  
  const UI_MAPPER = {
    ['Favourites']: {
      header: <Text style={styles.header}>{t('Wishlist')}</Text>,
      title: t('Sign in and never lose track of your wishlist!'),
      image: require('../../assets/images/favs_3d.png'),
    },
    ['Orders']: {
      header: <Text style={styles.header}>{t('Orders')}</Text>,
      title: t('Sign in to check your order history and status!'),
      image: require('../../assets/images/orders_3d.png'),
    },
    ['Profile']: {
      header: <ProfileHeader />,
      title: t('Sign in to manage your profile and preferences!'),
      image: require('../../assets/images/profile_3d.png'),
    },
  };

  return (
    <Container>
      <View style={styles.container}>
        {UI_MAPPER?.[tabName]?.header}
        <Spacer spacing={172} />
        <View style={styles.innerContainer}>
          <Image source={UI_MAPPER?.[tabName]?.image} style={styles.image} resizeMode="contain" />
          <Spacer spacing={8} />
          <Text style={styles.subtitle}>{UI_MAPPER?.[tabName]?.title}</Text>
          <Spacer spacing={24} />
          <PrimaryButton primaryLabel={t('Login')} onPress={() => login()} />
        </View>
        <View />
      </View>
    </Container>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
  },
  innerContainer: {
    alignItems: 'center',
    backgroundColor: Theme.colors.white,
    paddingHorizontal: 24,
    paddingBottom: 24,
    paddingTop: 16,
    borderRadius: 8,
  },
  image: {
    height: 84,
    width: 84,
  },
  header: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontWeight.regular,
    paddingVertical: 24,
    color: Theme.colors.darkBlue[900],
  },
  subtitle: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontWeight.regular,
    color: Theme.colors.darkBlue[900],
    textAlign: 'center',
  },
});

export default LoginPromptScreen;
