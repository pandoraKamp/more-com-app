import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Theme } from '@theme';
import { useNavigation } from '@react-navigation/native';
import { IconButton } from '@components/buttons';

export default function Header({
  title,
  canGoBack = true,
  right,
  goBackDestination,
  onBack,
}: {
  title?: string;
  canGoBack?: boolean;
  right?: JSX.Element;
  goBackDestination?: string;
  onBack?: () => void;
}) {
  const navigation = useNavigation();
  return (
    <View style={styles.container}>
      <View style={styles.leftContainer}>
        {canGoBack ? (
          <IconButton
            name={'chevron-left'}
            size={24}
            color={Theme.colors.darkBlue[900]}
            onPress={() =>
              onBack ? onBack() : goBackDestination ? (navigation as any).navigate(goBackDestination) : navigation.goBack()
            }
          />
        ) : null}
      </View>
      <Text style={styles.title}>{title ?? ''}</Text>
      <View style={styles.rightContainer}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    width: '100%',
    alignItems: 'center',
    paddingVertical: 28,
  },
  leftContainer: {
    flex: 1,
  },
  title: {
    color: Theme.colors.darkBlue[900],
    textAlign: 'center',
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
  },
  rightContainer: {
    flex: 1,
  },
});