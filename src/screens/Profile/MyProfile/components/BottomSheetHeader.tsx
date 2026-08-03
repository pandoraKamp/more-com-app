import React from 'react';
import { StyleSheet, Text, Pressable, View } from 'react-native';
import { useT } from '@transifex/react';

import { IconButton } from '@components/buttons';

import { Theme } from '@theme';
import { useUserStore } from '@store';

export default function BottomSheetHeader({
  onClose,
  onDone,
  hasBackButton = false,
  title,
}: {
  title: string;
  hasBackButton: boolean;
  onDone?: () => void;
  onClose: () => void;
}) {
  const t = useT();
  const { fontScale } = useUserStore();

  return (
    <View>
      <View style={styles.container}>
        <View style={{ flex: 1 }}>
          <IconButton
            name={hasBackButton ? 'chevron-left' : 'cross'}
            size={24 * fontScale}
            color="black"
            onPress={onClose}
          />
        </View>
        <View style={{ flex: 4, alignItems: 'center' }}>
          <Text style={styles.title}>{title}</Text>
        </View>
        <View style={{ flex: 1, alignItems: 'flex-end' }}>
          {onDone ? (
            <Pressable onPress={onDone}>
              {({ pressed }) => (
                <Text style={[styles.button, { color: pressed ? Theme.colors.purple[900] : Theme.colors.purple[500] }]} numberOfLines={1}>
                  {t('Done')}
                </Text>
              )}
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 26,
    paddingBottom: 26,
    backgroundColor: 'white',
    zIndex: 100,
  },
  title: {
    lineHeight: 24,
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    textAlign: 'center',
  },
  button: {
    lineHeight: 24,
    color: Theme.colors.purple[500],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
  },
});
