import React from 'react';
import { Text, TouchableOpacity, TouchableHighlight, View } from 'react-native';
import { MoreIcons } from '../../components/icons';
import { Theme } from '../../theme';

export default function ProfileButtons() {
  return (
    <View style={{ backgroundColor: 'white', borderRadius: 16 }}>
      <TouchableHighlight
        onPress={() => console.log(1)}
        underlayColor={Theme.colors.grey[200]}
        style={{
          borderTopLeftRadius: 16,
          borderTopRightRadius: 16,
        }}
      >
        <View
          style={{
            paddingTop: 16,
            paddingHorizontal: 16,
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
            flexDirection: 'row',
            justifyContent: 'space-between',
            paddingBottom: 16,
          }}
        >
          <View>
            <Text
              style={{
                fontFamily: 'AvertaPE-Regular',
                lineHeight: 24,
                fontSize: 16,
                fontWeight: '400',
                color: Theme.colors.darkBlue[900],
              }}
            >
              Manage account
            </Text>
          </View>
          <View>
            <MoreIcons name="chevron-right" size={24} color={Theme.colors.darkBlue[900]} />
          </View>
        </View>
      </TouchableHighlight>
      <TouchableHighlight onPress={() => console.log(1)} underlayColor={Theme.colors.grey[200]}>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            paddingHorizontal: 16,
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
            marginBottom: 16,
            paddingTop: 16,
          }}
        >
          <View>
            <Text
              style={{
                fontFamily: 'AvertaPE-Regular',
                lineHeight: 24,
                fontSize: 16,
                fontWeight: '400',
                color: Theme.colors.darkBlue[900],
              }}
            >
              Ticket profiles
            </Text>
          </View>
          <View>
            <MoreIcons name="chevron-right" size={24} color={Theme.colors.darkBlue[900]} />
          </View>
        </View>
      </TouchableHighlight>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          paddingHorizontal: 16,
          borderTopLeftRadius: 16,
          borderTopRightRadius: 16,
          marginBottom: 24,
          marginTop: 16,
        }}
      >
        <View>
          <Text
            style={{
              fontFamily: 'AvertaPE-Regular',
              lineHeight: 24,
              fontSize: 16,
              fontWeight: '400',
              color: Theme.colors.darkBlue[900],
            }}
          >
            Shipping addresses
          </Text>
        </View>
        <View>
          <MoreIcons name="chevron-right" size={24} color={Theme.colors.darkBlue[900]} />
        </View>
      </View>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          paddingHorizontal: 16,
          borderTopLeftRadius: 16,
          borderTopRightRadius: 16,
          marginBottom: 24,
        }}
      >
        <View>
          <Text
            style={{
              fontFamily: 'AvertaPE-Regular',
              lineHeight: 24,
              fontSize: 16,
              fontWeight: '400',
              color: Theme.colors.darkBlue[900],
            }}
          >
            Support
          </Text>
        </View>
        <View>
          <MoreIcons name="chevron-right" size={24} color={Theme.colors.darkBlue[900]} />
        </View>
      </View>
    </View>
  );
}
