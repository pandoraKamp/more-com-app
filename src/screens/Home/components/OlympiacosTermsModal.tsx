import React from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';

type Props = {
  url: string | null;
  onClose: () => void;
  onComplete: () => void;
};

const OlympiacosTermsModal = ({ url, onClose, onComplete }: Props) => {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={!!url} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, paddingTop: insets.top }}>
        <View style={styles.bar}>
          <Pressable onPress={onClose} style={styles.close} hitSlop={12}>
            <MoreIcons name={'chevron-left'} size={24} color={Theme.colors.darkBlue[900]} />
          </Pressable>
        </View>
        {url ? (
          <WebView
            source={{ uri: url }}
            originWhitelist={['*']}
            javaScriptEnabled={true}
            sharedCookiesEnabled={false}
            onNavigationStateChange={(navState) => {
              if (navState.url.includes('moreapp.more.com') && !navState.url.includes('login.more.com')) {
                onComplete();
              }
            }}
          />
        ) : null}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  bar: {
    height: 44,
    backgroundColor: Theme.colors.white,
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  close: {
    alignSelf: 'flex-start',
    justifyContent: 'center',
  },
});

export default OlympiacosTermsModal;
