import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { IconButton } from '@components/buttons';

import { Theme } from '@theme';

const OrderDetailsHeader = ({
  title,
  canGoBack = true,
  rightIcon,
}: {
  title?: string;
  canGoBack?: boolean;
  rightIcon?: string;
}) => {
  const navigation = useNavigation();
  return (
    <View style={styles.container}>
      <View style={styles.leftContainer}>
        {canGoBack ? (
          <IconButton
            name={'chevron-left'}
            size={24}
            color={Theme.colors.darkBlue[900]}
            onPress={() => navigation.goBack()}
          />
        ) : null}
      </View>
      <Text style={styles.title} numberOfLines={1}>{title ?? ''}</Text>
      <View style={styles.rightContainer}>
        <IconButton
          name={rightIcon ?? ''}
          size={24}
          color={Theme.colors.darkBlue[900]}
          onPress={() => navigation.goBack()}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    width: '100%',
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 16,
  },
  leftContainer: {
    flex: 1,
  },
  title: {
    color: Theme.colors.darkBlue[900],
    textAlign: 'center',
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    maxWidth: '70%',
  },
  rightContainer: {
    flex: 1,
  },
});

export default OrderDetailsHeader;
