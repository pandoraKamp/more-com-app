import React, { forwardRef } from 'react';
import { View, StyleSheet, Image, Text, Platform } from 'react-native';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';
import { useT } from '@transifex/react';

import Spacer from '@components/Spacer';
import { PrimaryButton } from '@components/buttons';
import SecondaryButton from '@components/buttons/SecondaryButton';

import { Theme } from '@theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type LoginPromptProps = {
  onPrimaryPress: () => void;
  onSecondaryPress: () => void;
};

const LoginPrompt = forwardRef<ActionSheetRef, LoginPromptProps>((props, ref) => {
  const t = useT();
  const { onPrimaryPress, onSecondaryPress } = props;
  const { bottom } = useSafeAreaInsets();

  return (
    <View style={{ width: '100%' }}>
      <ActionSheet
        ref={ref}
        gestureEnabled={false}
        indicatorStyle={styles.indicator}
        useBottomSafeAreaPadding={true}
        closable={false}
      >
        <View style={[styles.container, { paddingBottom: Platform.OS === 'ios' ? bottom + 32 : 32 }]}>
          <Spacer spacing={24} />
          <Image source={require('../../../assets/images/profile_3d.png')} resizeMode="contain" style={styles.image} />
          <Spacer spacing={8} />
          <Text style={styles.title}>{t('All your tickets in one place')}</Text>
          <Text style={styles.subtitle}>
            {t('Sign in or create an account for quick and easy access to your orders.')}
          </Text>
          <Spacer spacing={24} />
          <PrimaryButton primaryLabel={t('Sign up')} onPress={onPrimaryPress} />
          <Spacer spacing={16} />
          <SecondaryButton label={t('Continue as a guest')} onPress={onSecondaryPress} outline />
        </View>
      </ActionSheet>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  indicator: {
    backgroundColor: Theme.colors.darkBlue[200],
    marginTop: 16,
    height: 4,
  },
  image: {
    height: 84,
    width: 84,
  },
  title: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
    textAlign: 'center',
  },
  subtitle: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
    textAlign: 'center',
  },
});

export default LoginPrompt;
