import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { MoreIcons } from '@components/icons';
import { Theme } from '@theme';
import { NavigationProp, useNavigation } from '@react-navigation/native';

const LeftElement = ({ navigation }: { navigation: NavigationProp<ReactNavigation.RootParamList> }) => (
  <Pressable onPress={() => navigation.canGoBack() && navigation.goBack()}>
    <MoreIcons name="chevron-left" size={32} color={Theme.colors.darkBlue[900]} />
  </Pressable>
);

export default function Header({
  title,
  canGoBack = true,
  right,
}: {
  title?: string;
  canGoBack?: boolean;
  right?: JSX.Element;
}) {
  const navigation = useNavigation();
  return (
    <View style={styles.container}>
      <View style={styles.leftContainer}>{canGoBack ? <LeftElement navigation={navigation} /> : null}</View>
      <View style={styles.titleContainer}>
        <Text style={styles.title}>{title ?? ''}</Text>
      </View>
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
  titleContainer: {
    flex: 2,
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
