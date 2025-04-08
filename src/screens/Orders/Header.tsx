import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MoreIcons } from '@components/icons';
import { Theme } from '@theme';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

const LeftElement = ({ navigation }: { navigation: NavigationProp<ReactNavigation.RootParamList> }) => (
  <Pressable onPress={() => navigation.canGoBack() && navigation.goBack()}>
    <MoreIcons name="chevron-left" size={32} color={Theme.colors.darkBlue[900]} />
  </Pressable>
);

export default function Header({
  title,
  canGoBack = true,
  right,
  isLoading = false,
}: {
  title?: string;
  canGoBack?: boolean;
  right?: JSX.Element;
  isLoading?: boolean;
}) {
  const navigation = useNavigation();
  return (
    <View style={styles.container}>
      <View style={styles.leftContainer}>{canGoBack ? <LeftElement navigation={navigation} /> : null}</View>
      {isLoading ? (
        <SkeletonContent
          containerStyle={{ flex: 1 }}
          isLoading={true}
          useAnimatedDriver={true}
          boneColor={Theme.colors.grey[600]}
          layout={[{ key: 'switch', width: 134, height: 36, borderRadius: 4 }]}
        />
      ) : (
        <View style={styles.titleContainer}>
          <Text style={styles.title}>{title ?? ''}</Text>
        </View>
      )}
      <View style={styles.rightContainer}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    width: '100%',
    alignItems: 'center',
    paddingVertical: 24,
  },
  leftContainer: {
    flex: 1,
  },
  titleContainer: {
    flex: 2,
  },
  title: {
    color: Theme.colors.grey[1100],
    textAlign: 'center',
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 24,
  },
  rightContainer: {
    flex: 1,
  },
});
