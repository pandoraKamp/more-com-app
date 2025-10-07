import { useMemo } from 'react';
import { useFormContext } from 'react-hook-form';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useMutation } from '@tanstack/react-query';
import { useT } from '@transifex/react';

import { renewPassword } from '@api';

import Header from '../Header';
import { PrimaryButton } from '@components/buttons';
import SecondaryButton from '@components/buttons/SecondaryButton';
import Spacer from '@components/Spacer';
import Container from '@components/Container';

import { StatusType } from '@types';
import { Theme } from '@theme';
import { PROFILE_ROUTES } from '../../../constants/routes';

type PasswordCompletionProps = {
  status: typeof StatusType;
};

const successImage = require('../../../../assets/images/success.png');
const errorImage = require('../../../../assets/images/error.png');

const PasswordCompletion = (props: PasswordCompletionProps) => {
  const t = useT();
  const { navigation, route } = props;
  const { status } = route?.params;
  const { getValues } = useFormContext();
  const newPassword = useMemo(() => getValues('newPassword'), [getValues]);
  const otp = useMemo(() => getValues('otp'), [getValues]);
  const { mutate: updatePassword, isLoading } = useMutation(
    ({ newPassword, otp }) => renewPassword({ newPassword, otp }),
    {
      retry: 2,
      onSuccess: () => {
        navigation.navigate(PROFILE_ROUTES.PASSWORD_COMPLETION, { status: StatusType.SUCCESS });
      },
      onError: (error) => {
        navigation.navigate(PROFILE_ROUTES.PASSWORD_COMPLETION, { status: StatusType.ERROR });
      },
    },
  );

  const UI = {
    [StatusType.SUCCESS]: {
      svg: successImage,
      title: t('Congratulations!'),
      subtitle: t('You have successfully changed your password.'),
      hasButton: false,
      buttonLabel: '',
    },
    [StatusType.ERROR]: {
      svg: errorImage,
      title: t('Oops!'),
      subtitle: t('Something went wrong. Try again to change your password.'),
      hasButton: true,
      buttonLabel: t('Change password'),
    },
  };

  const handleSecondaryButtonPress = () => {
    updatePassword({ newPassword, otp });
  };

  const handlePrimaryButtonPress = () => {
    navigation.navigate(PROFILE_ROUTES.PROFILE);
  };

  return (
    <Container>
      <View style={styles.container}>
        <Header title="" canGoBack={false} />
        <Spacer spacing={100} />
        <Image source={UI[status].svg} style={styles.image} resizeMode="contain" />
        <Text style={styles.title}>{UI[status].title}</Text>
        <Spacer spacing={20} />
        <Text style={styles.subtitle}>{UI[status].subtitle}</Text>
        {UI[status].hasButton ? (
          <SecondaryButton label={UI[status].buttonLabel} onPress={handleSecondaryButtonPress} isDisabled={isLoading} />
        ) : (
          <View style={styles.buttonContainer}>
            <PrimaryButton primaryLabel={t('Back to home')} onPress={handlePrimaryButtonPress} />
          </View>
        )}
      </View>
    </Container>
  );
};

const styles = StyleSheet.create({
  container: { alignItems: 'center', flex: 1 },
  image: {
    width: 236,
    height: 200,
  },
  title: {
    fontSize: Theme.fonts.fontSize.h5,
    fontFamily: Theme.fonts.fontFamily.semibold,
    textAlign: 'center',
    color: Theme.colors.darkBlue[900],
  },
  subtitle: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.grey[700],
    textAlign: 'center',
    width: 238,
  },
  buttonContainer: {
    position: 'absolute',
    bottom: 40,
    width: '100%',
  },
});

export default PasswordCompletion;
