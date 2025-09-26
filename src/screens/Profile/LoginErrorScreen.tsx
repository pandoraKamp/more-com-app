import { Image, StyleSheet, Text, View } from 'react-native';

import Container from '@components/Container';

import { Theme } from '@theme';
import Spacer from '@components/Spacer';
import { PrimaryButton } from '@components/buttons';
import { useQuery } from '@tanstack/react-query';
import { fetchUser } from '@api';
import { mapUserData } from '../../mappings/getUser';
import { PROFILE_ROUTES } from '../../constants/routes';
import { useUserStore } from '@store';
import { useEffect } from 'react';

const errorImage = require('../../../assets/images/errorImage_3d.png');

const LoginErrorScreen = ({ navigation }) => {
  const { user, setUser } = useUserStore();

  const { refetch } = useQuery({
    queryKey: ['user'],
    queryFn: fetchUser,
    enabled: false,
    onSuccess: (data) => {
      setUser(mapUserData(data));
      navigation.navigate(PROFILE_ROUTES.PROFILE);
    },
  });

  useEffect(() => {
    if (user) navigation.navigate(PROFILE_ROUTES.PROFILE);
  }, [user]);

  return (
    <Container>
      <View style={{ alignItems: 'center', justifyContent: 'center', flex: 1 }}>
        <View style={styles.subContainer}>
          <Image source={errorImage} style={styles.image} resizeMode="contain" />
          <Spacer spacing={8} />
          <Text style={styles.title}>{'Something went wrong. '}</Text>
          <Text style={styles.subtitle}>{'Please log in again to access your profile.'}</Text>
          <Spacer spacing={40} />
          <PrimaryButton primaryLabel="Log in" onPress={() => refetch()} />
        </View>
      </View>
    </Container>
  );
};

const styles = StyleSheet.create({
  subContainer: {
    width: '100%',
    backgroundColor: Theme.colors.white,
    borderRadius: 8,
    paddingHorizontal: 24,
    paddingBottom: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: 124,
    height: 124,
  },
  title: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    includeFontPadding: false,
    textAlign: 'center',
  },
  subtitle: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
    textAlign: 'center',
  },
});

export default LoginErrorScreen;
function setUser(arg0: any) {
  throw new Error('Function not implemented.');
}
