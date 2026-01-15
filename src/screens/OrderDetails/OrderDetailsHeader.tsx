import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { IconButton } from '@components/buttons';

import { Theme } from '@theme';

const OrderDetailsHeader = ({
  title,
  canGoBack = true,
  rightIcon,
  rightIconOnPress
}: {
  title?: string;
  canGoBack?: boolean;
  rightIcon?: string;
  rightIconOnPress?: () => void;
}) => {
  const navigation = useNavigation();

  return (
    <View style={styles.container}>
      {canGoBack ? (
        <IconButton
          name={'chevron-left'}
          size={24}
          color={Theme.colors.darkBlue[900]}
          onPress={() => navigation.goBack()}
        />
      ) : null}
      <Text style={styles.title} numberOfLines={1}>
        {title ?? ''}
      </Text>
      <IconButton name={rightIcon ?? 'context'} size={24} color={Theme.colors.darkBlue[900]} onPress={rightIconOnPress} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 16,
  },
  title: {
    color: Theme.colors.darkBlue[900],
    textAlign: 'center',
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    maxWidth: '70%',
  },
});

export default OrderDetailsHeader;
