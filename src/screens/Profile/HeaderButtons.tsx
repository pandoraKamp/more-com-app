import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { IconButton } from '@components/buttons';
import { Theme } from '@theme';

export default function ProfileHeader() {
  const [isGearActive, setIsGearActive] = useState<boolean>(false);
  const [isBellActive, setIsBellActive] = useState<boolean>(false);

  return (
    <View style={styles.iconButtonsContainer}>
      <IconButton
        name="profile-gear"
        size={32}
        style={styles.gearButton}
        color={isGearActive ? Theme.colors.purple[900] : Theme.colors.purple[500]}
        onPressIn={() => setIsGearActive(true)}
        onPressOut={() => setIsGearActive(false)}
      />
      <IconButton
        name="profile-notification-bell"
        size={32}
        color={isBellActive ? Theme.colors.purple[900] : Theme.colors.purple[500]}
        onPressIn={() => setIsBellActive(true)}
        onPressOut={() => setIsBellActive(false)}
      >
        <Text
          style={[
            styles.iconButtonBadge,
            { color: isBellActive ? Theme.colors.purple[900] : Theme.colors.purple[500] },
          ]}
        >
          +99
        </Text>
      </IconButton>
    </View>
  );
}

const styles = StyleSheet.create({
  iconButtonsContainer: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'flex-end',
    paddingRight: 16,
  },
  gearButton: {
    paddingRight: 16,
  },
  iconButtonBadge: {
    fontSize: 10,
    left: 23,
    bottom: 35,
    fontFamily: 'AvertaPE-Regular',
    fontWeight: '600',
  },
});
