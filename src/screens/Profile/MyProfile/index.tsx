import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { Theme } from '@theme';
import Header from '../components/Header';
import Avatar from '../components/Avatar';

function Separator() {
  return (
    <View style={{ borderBottomColor: Theme.colors.grey[500], borderBottomWidth: 1, marginBottom: 8, paddingTop: 8 }} />
  );
}

type LabeledInputProps = TextInputProps & { label: string };

function LabeledInput(props: LabeledInputProps) {
  return (
    <View style={{ flexDirection: 'row', width: '100%', paddingVertical: 8 }}>
      <View style={{ width: '20%' }}>
        <Text
          style={{
            fontSize: 12,
            lineHeight: 16,
            fontWeight: '600',
            fontFamily: 'AvertaPE-Regular',
            color: '#0d0c1c',
            textAlign: 'left',
          }}
        >
          {props.label}
        </Text>
      </View>
      <TextInput placeholder="Barbie" placeholderTextColor={'#000'} />
    </View>
  );
}

export default function MyProfile() {
  return (
    <SafeAreaView style={styles.container}>
      <Header title="My Profile" />
      <Avatar />
      <View style={{ marginTop: 40, padding: 8 }}>
        <LabeledInput label="First Name" placeholder="Barbie" />
        <Separator />
        <LabeledInput label="Last Name" placeholder="Barbie" />
        <Separator />
        <LabeledInput label="Email" placeholder="Barbie" />
        <Separator />
        <LabeledInput label="Mobile" placeholder="Barbie" />
        <Separator />
        <LabeledInput label="Birthday" placeholder="Barbie" />
        <Separator />
        <LabeledInput label="Country" placeholder="Barbie" />
      </View>
      <Pressable
        style={{
          alignSelf: 'center',
          width: '100%',
          flexDirection: 'row',
          position: 'absolute',
          bottom: 40,
          paddingHorizontal: 24,
          paddingVertical: 16,
          backgroundColor: Theme.colors.purple[500],
          justifyContent: 'center',
          borderRadius: 24,
        }}
      >
        <Text style={styles.buttonText}>Save</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.grey[300],
    padding: 16,
  },
  buttonsContainer: {
    marginTop: 40,
  },
  buttonText: {
    fontSize: 16,
    lineHeight: 16,
    fontWeight: '600',
    fontFamily: 'AvertaPE-Regular',
    color: '#fff',
    textAlign: 'center',
  },
});
