import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StyleSheet, View } from 'react-native';
import { Theme } from '@theme';
import Header from '../components/Header';
import Avatar from '../components/Avatar';
import LabeledInput from './LabeledInput';
import Separator from './Separator';
import { PrimaryButton } from '@components/buttons';

export default function MyProfile() {
  return (
    <SafeAreaView style={styles.container}>
      <Header title="My Profile" />
      <Avatar initials="BK" />
      <View style={styles.formContainer}>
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
        <Separator />
      </View>
      <PrimaryButton text="Save" style={styles.button} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.grey[300],
    padding: 16,
  },
  formContainer: {
    marginTop: 40,
    padding: 8,
  },
  button: {
    position: 'absolute',
    bottom: 40,
  },
});
