import React, { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useForm, Controller } from 'react-hook-form';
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
  const [date, setDate] = useState(new Date());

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
            <Label label="First Name">
              <Controller
                control={control}
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input placeholder="" onBlur={onBlur} onChangeText={onChange} value={value} />
                )}
                name="firstName"
              />
            </Label>
            <Separator />
            <Label label="Last Name">
              <Controller
                control={control}
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input placeholder="" onBlur={onBlur} onChangeText={onChange} value={value} />
                )}
                name="lastName"
              />
            </Label>
            <Separator />
            <Label label="Email">
              <Controller
                control={control}
                rules={{
                  required: true,
                  pattern: { value: /[a-z0-9]+@[a-z]+.[a-z]{2,3}/, message: 'Not an valid email' },
                }}
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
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
            </Label>
            <Separator />
            <Label
              label="Mobile"
              leftElement={() => (
                <Pressable onPress={() => setIsVisible(true)}>
                  <Text>+30</Text>
                </Pressable>
              )}
            >
              <Controller
                control={control}
                rules={{
                  pattern: {
                    value: /^(\+\d{1,2}\s?)?1?-?\.?\s?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}$/,
                    message: 'Not a valid phone number',
                  },
                }}
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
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
            </Label>
            <Separator />
            <Pressable onPress={() => setDatePickerVisible(true)}>
              <Label label="Birthday">
                <Text>{date.toDateString()}</Text>
              </Label>
            </Pressable>
            <Separator />
            <Label label="Country">
              <Controller
                control={control}
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input placeholder="" onBlur={onBlur} onChangeText={onChange} value={value} />
                )}
                name="country"
              />
            </Label>
            <Separator />
          </View>
        </ScrollView>
        <PrimaryButton text="Save" style={styles.button} onPress={handleSubmit(onSubmit)} />
        <PhoneSelectModal isVisible={isVisible} onClose={() => setIsVisible(false)} />
        <DatePickerModal
          isVisible={isDatePickerVisible}
          selected={date}
          onSelect={setDate}
          onDismiss={() => setDatePickerVisible(false)}
        />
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
