import React from 'react';
import { Text, View } from 'react-native';
import { Theme } from '../../theme';

export default function SignOutButton() {
  return (
    <View style={{ padding: 16 }}>
      <Text
        style={{
          fontFamily: 'AvertaPE-Regular',
          lineHeight: 16,
          fontSize: 16,
          fontWeight: '600',
          color: Theme.colors.purple[500],
        }}
      >
        Sign out
      </Text>
    </View>
  );
}
