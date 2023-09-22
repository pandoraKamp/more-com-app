import React from 'react';
import { StyleSheet, Text, TouchableHighlight, View } from 'react-native';
import { MoreIcons } from '../../components/icons';
import { Theme } from '../../theme';

export default function ProfileButtons() {
  return (
    <View style={styles.container}>
      <TouchableHighlight onPress={() => console.log(1)} underlayColor={Theme.colors.grey[200]}>
        <View style={styles.topButtonContainer}>
          <View style={styles.innerContainer}>
            <MoreIcons name="profile" color={Theme.colors.darkBlue[900]} size={24} style={{ marginRight: 4 }} />
            <Text style={styles.buttonText}>Manage account</Text>
          </View>
          <MoreIcons name="chevron-right" size={24} color={Theme.colors.darkBlue[900]} />
        </View>
      </TouchableHighlight>
      <TouchableHighlight onPress={() => console.log(1)} underlayColor={Theme.colors.grey[200]}>
        <View style={styles.middleButtonContainer}>
          <View style={styles.innerContainer}>
            <MoreIcons name="ticket" color={Theme.colors.darkBlue[900]} size={24} style={{ marginRight: 4 }} />
            <Text style={styles.buttonText}>Ticket profiles</Text>
          </View>
          <MoreIcons name="chevron-right" size={24} color={Theme.colors.darkBlue[900]} />
        </View>
      </TouchableHighlight>
      <TouchableHighlight onPress={() => console.log(1)} underlayColor={Theme.colors.grey[200]}>
        <View style={styles.middleButtonContainer}>
          <View>
            <Text style={styles.buttonText}>Shipping addresses</Text>
          </View>
          <MoreIcons name="chevron-right" size={24} color={Theme.colors.darkBlue[900]} />
        </View>
      </TouchableHighlight>
      <TouchableHighlight onPress={() => console.log(1)} underlayColor={Theme.colors.grey[200]}>
        <View style={styles.bottomButtonContainer}>
          <View>
            <Text style={styles.buttonText}>Support</Text>
          </View>
          <MoreIcons name="chevron-right" size={24} color={Theme.colors.darkBlue[900]} />
        </View>
      </TouchableHighlight>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'white',
    borderRadius: 16,
  },
  topButtonContainer: {
    paddingTop: 16,
    paddingBottom: 12,
    paddingHorizontal: 16,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  buttonText: {
    fontFamily: 'AvertaPE-Regular',
    lineHeight: 24,
    fontSize: 16,
    fontWeight: '400',
    color: Theme.colors.darkBlue[900],
  },
  middleButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  bottomButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  innerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
