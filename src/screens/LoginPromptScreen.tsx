import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

import { useAuthStore } from '@store';

import { PrimaryButton } from '@components/buttons';

const LoginPromptScreen = () => {
  const { login } = useAuthStore();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome to More.com App</Text>
      <Text style={styles.subtitle}>Please log in to continue</Text>
      <PrimaryButton primaryLabel="Login" onPress={() => login()} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 32,
  },
});

export default LoginPromptScreen;
