import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Theme } from '../../theme';

export default function SignOutButton() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Sign out</Text>
    </View>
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
