import React, { useCallback } from 'react';
import { TouchableOpacity, StyleSheet, Text, View } from 'react-native';
import Intercom from '@intercom/intercom-react-native';
import { Theme } from '@theme';
import { useAuthStore } from '@store';

export default function SignOutButton() {
  const { isAuthenticated, logout } = useAuthStore();

  const onSignOut = useCallback(async () => {
    await Intercom.logout();
    if (isAuthenticated) {
      await logout();
    }
  }, [isAuthenticated, logout]);

  return (
    <TouchableOpacity onPress={onSignOut}>
      <View style={styles.container}>
        <Text style={styles.text}>Sign out</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  text: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    lineHeight: 16,
    fontSize: Theme.fonts.fontSize.body1,
    color: Theme.colors.purple[500],
  },
});
