import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MoreIcons } from '@components/icons';
import { Theme } from '@theme';
import { NavigationProp, useNavigation } from '@react-navigation/native';

const LeftElement = ({ navigation }: { navigation: NavigationProp<ReactNavigation.RootParamList> }) => (
  <Pressable onPress={() => navigation.canGoBack() && navigation.goBack()}>
    <MoreIcons name="chevron-left" size={32} color={Theme.colors.darkBlue[900]} />
  </Pressable>
);

export default function Header({ title, left, right }: { title?: string; left?: JSX.Element; right?: JSX.Element }) {
  const navigation = useNavigation();
  return (
    <View style={styles.container}>
      <View style={styles.leftContainer}>{left ?? <LeftElement navigation={navigation} />}</View>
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
    justifyContent: 'space-between',
    paddingBottom: 36,
  },
  leftContainer: {
    flex: 1,
  },
  titleContainer: {
    flex: 2,
  },
  title: {
    color: '#000',
    textAlign: 'center',
    fontFamily: 'AvertaPE-Regular',
    fontSize: 16,
    fontStyle: 'normal',
    fontWeight: '600',
    lineHeight: 24,
  },
  rightContainer: {
    flex: 1,
  },
});
