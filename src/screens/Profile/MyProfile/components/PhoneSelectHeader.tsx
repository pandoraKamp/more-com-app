import { IconButton } from '@components/buttons';
import { Theme } from '@theme';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function PhoneSelectHeader({ onClose }: { onClose: () => void }) {
  return (
    <View style={styles.container}>
      <IconButton name="cross" size={36} color="black" onPress={onClose} />
      <Text style={styles.title}>Choose your country code</Text>
      <TouchableOpacity onPress={onClose}>
        <Text style={styles.button}>Done</Text>
      </TouchableOpacity>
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
    lineHeight: 24,
    textAlign: 'center',
    fontWeight: Theme.fonts.fontWeight.semibold,
    fontSize: Theme.fonts.fontSize.body1,
  },
  button: {
    color: Theme.colors.purple[500],
    fontSize: Theme.fonts.fontSize.body2,
    fontWeight: Theme.fonts.fontWeight.semibold,
  },
});
