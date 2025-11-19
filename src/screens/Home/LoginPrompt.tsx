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
        safeAreaInsets={{ top: 0, bottom: 0, left: 0, right: 0 }}
      >
        <View style={styles.container}>
          <Spacer spacing={24} />
          <Image source={require('../../../assets/images/favs_3d.png')} resizeMode="contain" style={styles.image} />
          <Spacer spacing={8} />
          <Text style={styles.subtitle}>
            {t('Sign in or create an account to start saving your favourite events.')}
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
  subtitle: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
    textAlign: 'center',
  },
});

export default LoginPrompt;
