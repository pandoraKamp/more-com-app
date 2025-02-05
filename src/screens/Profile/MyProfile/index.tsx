import React, { useEffect, useRef, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StyleSheet, View } from 'react-native';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { ScrollView } from 'react-native-gesture-handler';

import { fetchUser, updateUser } from '@api';
import { formatDate, parseDate } from '../helpers/formUtils';

import { PrimaryButton } from '@components/buttons';
import Header from '../components/Header';
import Avatar from '../components/Avatar';
import Label from './Label';
import Separator from './Separator';
import DatePickerModal from './DatePickerModal';
import FormField from './FormField';
import DatePickerField from './DatePickerField';
import CountryField from './CountryField';
import MobileField from './MobileField';

import { Theme } from '@theme';
import { Country, StatusType, User } from '@types';

import { ActionSheetRef } from 'react-native-actions-sheet';
import ImagePicker from './ImagePicker';

const countries = require('./components/CountriesList/countries.json') as Country[];
type FormData = Pick<User, 'firstName' | 'lastName' | 'email' | 'phonenumber' | 'birthDate' | 'country'>;

export default function MyProfile() {
  const [isVisible, setIsVisible] = useState<boolean>(false);
  const [isCountryVisible, setIsCountryVisible] = useState<boolean>(false);
  const [isDatePickerVisible, setDatePickerVisible] = useState<boolean>(false);
  const { mutate, status } = useMutation((user: Partial<User>) => updateUser(user));
  const { data } = useQuery<User | undefined, Error>(['user'], fetchUser);
  const [date, setDate] = useState(parseDate(data?.birthDate));
  const [prefix, number] = data?.phonenumber ? data.phonenumber.split(' ') : ['', ''];
  const [selectedPrefix, setSelectedPrefix] = useState<Country>(() => {
    return countries.find((c) => c.dialCode === prefix);
  });

  const [selectedCountry, setSelectedCountry] = useState<Country>(() => {
    return countries.find((c) => c.countryCode === data?.country?.toUpperCase());
  });
  const actionSheetRef = useRef<ActionSheetRef>(null);

  const {
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isDirty },
  } = useForm<FormData>({
    defaultValues: {
      firstName: data?.firstName ?? '',
      lastName: data?.lastName ?? '',
      email: data?.email ?? '',
      phonenumber: data?.phonenumber,
      birthDate: data?.birthDate ?? '',
      country: data?.country ?? 'GR',
    },
  });

  useEffect(() => {
    if (data) {
      reset({
        firstName: data.firstName ?? '',
        lastName: data.lastName ?? '',
        email: data.email ?? '',
        phonenumber: data.phonenumber,
        birthDate: data.birthDate ?? '',
        country: data.country ?? 'GR',
      });
    }
  }, [data, reset]);

  const onSubmit = (formData: FormData) => {
    mutate(formData);
  };

  const contactFields = [
    { label: 'First Name', name: 'firstName' },
    { label: 'Last Name', name: 'lastName' },
    {
      label: 'Email',
      name: 'email',
      rules: {
        required: true,
        pattern: { value: /[a-z0-9]+@[a-z]+.[a-z]{2,3}/, message: 'Not an valid email' },
      },
    },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <Header title="My account" />
      <ScrollView contentContainerStyle={{ flex: 1 }}>
        <Avatar
          initials={`${data?.firstName[0]}${data?.lastName[0]}`}
          profileImg={data?.profilePhoto}
          editable={true}
          onPress={() => actionSheetRef.current?.show()}
        />
        <View style={styles.formContainer}>
          {contactFields?.map((field) => (
            <>
              <Label label={field.label}>
                <FormField name={field.name} control={control} rules={field?.rules} />
              </Label>
              <Separator />
            </>
          ))}
          <MobileField
            control={control}
            isVisible={isVisible}
            setIsVisible={setIsVisible}
            selectedPrefix={selectedPrefix}
            setSelectedPrefix={setSelectedPrefix}
          />
          <Separator />
          <DatePickerField
            control={control}
            name="birthDate"
            label="Date of Birth"
            placeholder="DD/MM/YYYY"
            selectedDate={date}
            onShow={(onChange) => {
              setDatePickerVisible(true);
              setDate(onChange);
            }}
          />
          <Separator />
          <CountryField
            isCountryVisible={isCountryVisible}
            setIsCountryVisible={setIsCountryVisible}
            control={control}
            selectedCountry={selectedCountry}
            setSelectedCountry={setSelectedCountry}
          />
          <Separator />
        </View>
      </ScrollView>
      <PrimaryButton
        primaryLabel="Save"
        onPress={handleSubmit(onSubmit)}
        isDisabled={(!isDirty && !!errors) || status !== StatusType.IDLE}
      />
      <DatePickerModal
        isVisible={isDatePickerVisible}
        selected={date}
        onSelect={(newDate) => {
          setDate(newDate);
          setValue('birthDate', formatDate(newDate));
        }}
        onDismiss={() => setDatePickerVisible(false)}
      />
      <ImagePicker ref={actionSheetRef} />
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
  placeholder: {
    fontSize: 16,
    fontWeight: Theme.fonts.fontWeight.regular,
  },
});
