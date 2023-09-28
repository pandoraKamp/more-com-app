import React, { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Intercom from '@intercom/intercom-react-native';
import { Theme } from '@theme';
import { useAuth } from '@auth';
import { useAuthStore } from '@store';

export default function SignOutButton() {
  const { logout } = useAuth();
  const { isAuthenticated } = useAuthStore();

  const onSignOut = useCallback(async () => {
    await Intercom.logout();
    if (isAuthenticated) {
      await logout();
    }
  }, [isAuthenticated, logout]);

  return (
    <Pressable onPress={onSignOut}>
      <View style={styles.container}>
        <Text style={styles.text}>Sign out</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  text: {
    fontFamily: 'AvertaPE-Regular',
    lineHeight: 16,
    fontSize: 16,
    fontWeight: '600',
    color: Theme.colors.purple[500],
  },
});
