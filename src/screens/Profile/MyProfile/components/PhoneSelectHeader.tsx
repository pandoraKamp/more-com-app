import { IconButton } from '@components/buttons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

export default function PhoneSelectHeader({ onClose }: { onClose: () => void }) {
  return (
    <View style={styles.container}>
      <IconButton name="cross" size={36} color="black" onPress={onClose} />
      <Text style={styles.title}>Choose your country code</Text>
      <View style={styles.right} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 28,
    backgroundColor: 'white',
    zIndex: 100,
  },
  title: {
    fontFamily: 'AvertaPE-Regular',
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 24,
    textAlign: 'center',
  },
  right: {
    width: 24,
    height: 24,
  },
});
