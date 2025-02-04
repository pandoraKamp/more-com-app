import React, { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useForm, Controller, Form } from 'react-hook-form';
import { ScrollView } from 'react-native-gesture-handler';
import { Theme } from '@theme';
import { User } from '@types';
import { fetchUser, updateUser } from '@api';
import { PrimaryButton } from '@components/buttons';
import Header from '../components/Header';
import Avatar from '../components/Avatar';
import Label from './Label';
import Separator from './Separator';
import KeyboardBehaviorWrapper from './KeyboardBehaviorWrapper';
import PhoneSelectModal from './PhoneSelectModal';
import DatePicker from 'react-native-date-picker';
import DatePickerModal from './DatePickerModal';
import FormField from './FormField';

type FormData = Pick<User, 'firstName' | 'lastName' | 'email' | 'phonenumber' | 'birthDate' | 'country'>;

const Input = (props: TextInputProps) => {
  return (
    <TextInput
      {...props}
      style={{
        width: '100%',
        paddingVertical: 13,
        fontSize: 16,
        fontWeight: '400',
        fontFamily: 'AvertaPE-Regular',
      }}
      cursorColor={Theme.colors.purple[500]}
      selectionColor={Theme.colors.purple[300]}
    />
  );
};

export default function MyProfile() {
  const [isVisible, setIsVisible] = useState<boolean>(false);
  const [isDatePickerVisible, setDatePickerVisible] = useState<boolean>(false);
  const updateUserProfile = useMutation((user: Partial<User>) => updateUser(user));
  const { data } = useQuery<User | undefined, Error>(['user'], fetchUser);
  const [date, setDate] = useState(undefined);
  const [selectedPrefix, setSelectedPrefix] = useState<{ name: string; dialCode: string; countryCode: string }>();
  console.log({ selectedPrefix });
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
    <SafeAreaView style={styles.container}>
      <Header title="My account" />
      <ScrollView contentContainerStyle={{ flex: 1 }}>
        <Avatar initials={`${data?.firstName[0]}${data?.lastName[0]}`} profileImg={data?.profilePhoto} />
        <View style={styles.formContainer}>
          <Label label="First Name">
            <FormField name="firstName" control={control} />
          </Label>
          <Separator />
          <Label label="Last Name">
            <FormField name="lastName" control={control} />
          </Label>
          <Separator />
          <Label label="Email">
            <FormField
              label="Email"
              name="email"
              placeholder="Email"
              rules={{
                required: true,
                pattern: { value: /[a-z0-9]+@[a-z]+.[a-z]{2,3}/, message: 'Not an valid email' },
              }}
              control={control}
            />
          </Label>
          <Separator />
          <Label label="Mobile">
            <FormField
              label="Mobile"
              name="phonenumber"
              placeholder="Mobile number"
              rules={{
                pattern: {
                  value: /^(\+\d{1,2}\s?)?1?-?\.?\s?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}$/,
                  message: 'Not a valid phone number',
                },
              }}
              control={control}
            />
          </Label>
          <Separator />
        </View>
      </ScrollView>
      <PrimaryButton primaryLabel="Save" onPress={handleSubmit(onSubmit)} />
      <PhoneSelectModal
        isVisible={isVisible}
        onClose={() => setIsVisible(false)}
        selectedPrefix={selectedPrefix}
        setSelectedPrefix={setSelectedPrefix}
      />
      <DatePickerModal
        isVisible={isDatePickerVisible}
        selected={date}
        onSelect={setDate}
        onDismiss={() => setDatePickerVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.grey[300],
    paddingHorizontal: 16,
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
