import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StyleSheet, View } from 'react-native';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useForm, Controller } from 'react-hook-form';
import { ScrollView } from 'react-native-gesture-handler';
import { Theme } from '@theme';
import { User } from '@types';
import { fetchUser, updateUser } from '@api';
import { PrimaryButton } from '@components/buttons';
import Header from '../components/Header';
import Avatar from '../components/Avatar';
import LabeledInput from './LabeledInput';
import Separator from './Separator';
import KeyboardBehaviorWrapper from './KeyboardBehaviorWrapper';

type FormData = Pick<User, 'firstName' | 'lastName' | 'email' | 'phonenumber' | 'birthDate' | 'country'>;

export default function MyProfile() {
  const updateUserProfile = useMutation((user: Partial<User>) => updateUser(user));
  const { data } = useQuery<User | undefined, Error>(['user'], fetchUser);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    defaultValues: {
      firstName: data?.firstName ?? '',
      lastName: data?.lastName ?? '',
      email: data?.email ?? '',
      phonenumber: data?.phonenumber ?? '',
      birthDate: data?.birthDate ?? '',
      country: data?.country ?? 'EN',
    },
  });

  const onSubmit = (formData: FormData) => updateUser(formData);

  return (
    <KeyboardBehaviorWrapper>
      <SafeAreaView style={styles.container}>
        <Header title="My Profile" />
        <ScrollView
          bounces={false}
          contentInsetAdjustmentBehavior="always"
          overScrollMode="always"
          showsVerticalScrollIndicator={true}
        >
          <Avatar initials={`${data?.firstName[0]}${data?.lastName[0]}`} />
          <View style={styles.formContainer}>
            <Controller
              control={control}
              render={({ field: { onChange, onBlur, value } }) => (
                <LabeledInput label="First Name" placeholder="" onBlur={onBlur} onChangeText={onChange} value={value} />
              )}
              name="firstName"
            />
            <Separator />
            <Controller
              control={control}
              render={({ field: { onChange, onBlur, value } }) => (
                <LabeledInput label="Last Name" placeholder="" onBlur={onBlur} onChangeText={onChange} value={value} />
              )}
              name="lastName"
            />
            <Separator />
            <Controller
              control={control}
              rules={{
                required: true,
                pattern: { value: /[a-z0-9]+@[a-z]+.[a-z]{2,3}/, message: 'Not an valid email' },
              }}
              render={({ field: { onChange, onBlur, value } }) => (
                <LabeledInput
                  label="Email"
                  placeholder=""
                  autoCapitalize="none"
                  inputMode="email"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                />
              )}
              name="email"
            />
            <Separator />
            <Controller
              control={control}
              rules={{
                pattern: {
                  value: /^(\+\d{1,2}\s?)?1?-?\.?\s?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}$/,
                  message: 'Not a valid phone number',
                },
              }}
              render={({ field: { onChange, onBlur, value } }) => (
                <LabeledInput
                  label="Mobile"
                  placeholder=""
                  returnKeyType="done"
                  inputMode="numeric"
                  autoCapitalize="none"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                />
              )}
              name="phonenumber"
            />
            <Separator />
            <Controller
              control={control}
              render={({ field: { onChange, onBlur, value } }) => (
                <LabeledInput
                  label="Birthday"
                  placeholder=""
                  returnKeyType="done"
                  inputMode="numeric"
                  autoCapitalize="none"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                />
              )}
              name="birthDate"
            />
            <Separator />
            <Controller
              control={control}
              render={({ field: { onChange, onBlur, value } }) => (
                <LabeledInput label="Country" placeholder="" onBlur={onBlur} onChangeText={onChange} value={value} />
              )}
              name="country"
            />
            <Separator />
          </View>
        </ScrollView>
        <PrimaryButton text="Save" style={styles.button} onPress={handleSubmit(onSubmit)} />
      </SafeAreaView>
    </KeyboardBehaviorWrapper>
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
