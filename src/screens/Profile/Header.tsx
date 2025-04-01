import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Theme } from '@theme';
import { StackActions, useNavigation } from '@react-navigation/native';
import { IconButton } from '@components/buttons';

export default function Header({
  title,
  canGoBack = true,
  right,
  goBackDestination,
}: {
  title?: string;
  canGoBack?: boolean;
  right?: JSX.Element;
  goBackDestination?: string;
}) {
  const navigation = useNavigation();
  return (
    <View style={styles.container}>
      <View style={styles.leftContainer}>
        {canGoBack ? (
          <IconButton
            name={'chevron-left'}
            size={32}
            color={Theme.colors.darkBlue[900]}
            onPress={() =>
              goBackDestination
                ? navigation.navigate(goBackDestination)
                : navigation.goBack()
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
    paddingBottom: Platform.OS === 'ios' ? 36 : 16,
    paddingTop: 16,
  },
  leftContainer: {
    flex: 1,
  },
  title: {
    color: Theme.colors.darkBlue[900],
    textAlign: 'center',
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body1,
  },
  rightContainer: {
    flex: 1,
  },
});
