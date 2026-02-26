import React, { forwardRef } from 'react';
import { View, StyleSheet, Image, Text, Platform } from 'react-native';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';
import { useT } from '@transifex/react';

import { useAuthStore } from '@store';

import Spacer from '@components/Spacer';
import { PrimaryButton } from '@components/buttons';

import { Theme } from '@theme';

type LoginPromptProps = {
  onDismiss: () => void;
};

const LoginPrompt = forwardRef<ActionSheetRef, LoginPromptProps>((props, ref) => {
  const t = useT();
  const { onDismiss } = props;
  const { login } = useAuthStore();

  return (
    <View style={{ width: '100%' }}>
      <ActionSheet
        ref={ref}
        gestureEnabled
        indicatorStyle={styles.indicator}
        onClose={onDismiss}
        useBottomSafeAreaPadding={false}
      >
        <View style={styles.container}>
          <Spacer spacing={24} />
          <Image source={require('../../../assets/images/artists.png')} resizeMode="contain" style={styles.image} />
          <Spacer spacing={8} />
          <Text style={styles.title}>
            {t('Sign in to follow this artist')}
          </Text>
          <Text style={styles.subtitle}>
            {t('Get updates on new releases, events, and announcements.')}
          </Text>
          <Spacer spacing={24} />
          <PrimaryButton primaryLabel={t('Sign up')} onPress={() => login()} />
        </View>
        <Spacer spacing={Platform.OS === 'android' ? 32 : 48} />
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
