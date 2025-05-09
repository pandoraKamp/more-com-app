import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useT } from '@transifex/react';

import { IconButton } from '@components/buttons';

import { Theme } from '@theme';

export default function BottomSheetHeader({
  onClose,
  onDone,
  title,
}: {
  title: string;
  onDone?: () => void;
  onClose: () => void;
}) {
  const t = useT();

  return (
    <View style={styles.container}>
      <IconButton name="cross" size={24} color="black" onPress={onClose} />
      <Text style={styles.title}>{title}</Text>
      {onDone ? (
        <TouchableOpacity onPress={onDone}>
          <Text style={styles.button}>{t('Done')}</Text>
        </TouchableOpacity>
      ) : (
        <View />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 26,
    backgroundColor: 'white',
    zIndex: 100,
  },
  title: {
    lineHeight: 24,
    textAlign: 'center',
    fontFamily: Theme.fonts.fontWeight.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  button: {
    lineHeight: 24,
    color: Theme.colors.purple[500],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontWeight.semibold,
  },
});
