import React, { useEffect, useRef, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Platform, StyleSheet, View } from 'react-native';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { ScrollView } from 'react-native-gesture-handler';
import { ActionSheetRef } from 'react-native-actions-sheet';
import Toast from 'react-native-toast-message';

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
import ImagePicker from './ImagePicker';
import Spacer from '@components/Spacer';
import { toastConfig } from '@components/toasts/toastConfig';

import { Theme } from '@theme';
import { Country, StatusType, User, FormData } from '@types';

const countries = require('./components/CountriesList/countries.json') as Country[];

export default function MyProfile({ route }) {
  const base64 = route?.params?.base64Image;
  const [isVisible, setIsVisible] = useState<boolean>(false);
  const [isCountryVisible, setIsCountryVisible] = useState<boolean>(false);
  const [isDatePickerVisible, setDatePickerVisible] = useState<boolean>(false);
  const [wantsToClearPhoto, setWantsToClearPhoto] = useState<boolean>(false);
  const { mutate, status } = useMutation((user: Partial<User>) => updateUser(user));
  const { data } = useQuery<User | undefined, Error>(['user'], fetchUser);
  const [date, setDate] = useState(parseDate(data?.birthDate));
  const [prefix, number] = data?.phonenumber ? data.phonenumber.split(' ') : ['', ''];
  const [selectedPrefix, setSelectedPrefix] = useState<Country>(() => {
    return countries.find((c) => c.dialCode === prefix);
  });

  const [selectedCountry, setSelectedCountry] = useState<Country>(() => {
    return countries.find((c) => c.countryCode === data?.locale?.toUpperCase());
  });
  const actionSheetRef = useRef<ActionSheetRef>(null);
  const finalStatuses = [StatusType.ERROR, StatusType.SUCCESS];

  const {
    control,
    handleSubmit,
    setValue,
    reset,
    trigger,
    formState: { errors, isDirty },
  } = useForm<FormData>({
    defaultValues: {
      firstName: data?.firstName ?? '',
      lastName: data?.lastName ?? '',
      email: data?.email ?? '',
      phonenumber: data?.phonenumber,
      birthDate: data?.birthDate ?? '',
      locale: data?.locale ?? 'GR',
    },
  });
  const isIdle = status === StatusType.IDLE;

  const hasErrors = Object.keys(errors).length > 0;

  const isDisabled = !(isIdle && ((isDirty && !hasErrors) || base64 || wantsToClearPhoto));

  const showToast = () => {
    Toast.show({
      type: 'success',
      text1: 'Your changes were successfully saved!🥳',
      position: 'top',
      topOffset: 100,
    });
  };

  useEffect(() => {
    if (finalStatuses.includes(status)) {
      showToast();
    }
  }, [status]);

  useEffect(() => {
    if (data) {
      reset({
        firstName: data.firstName ?? '',
        lastName: data.lastName ?? '',
        email: data.email ?? '',
        phonenumber: data.phonenumber,
        birthDate: data.birthDate ?? '',
        locale: data.locale ?? 'GR',
      });
    }
  }, [data, reset]);

  const profileImage = wantsToClearPhoto
    ? undefined
    : base64
    ? base64
    : data?.profilePhoto
    ? `data:image/png;base64,${data?.profilePhoto}`
    : undefined;

  const onSubmit = (formData: FormData) => {
    const updatedData = {
      ...formData,
      update_profilePhoto: true,
      profilePhoto: profileImage,
    };
    mutate(base64 || wantsToClearPhoto ? updatedData : formData);
  };

  const contactFields = [
    {
      label: 'First Name',
      name: 'firstName',
      rules: {
        required: true,
      },
      editable: status !== StatusType.LOADING,
    },
    {
      label: 'Last Name',
      name: 'lastName',
      rules: {
        required: true,
      },
      editable: status !== StatusType.LOADING,
    },
    {
      label: 'Email',
      name: 'email',
      editable: false,
      rules: {
        required: true,
        pattern: /[a-z0-9]+@[a-z]+.[a-z]{2,3}/,
      },
    },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <Header title="My account" />
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
        <Avatar
          initials={`${data?.firstName[0]}${data?.lastName[0]}`}
          profileImg={profileImage}
          editable={true}
          onPress={() => actionSheetRef.current?.show()}
        />
        <View>
          {contactFields?.map((field) => (
            <React.Fragment key={field.name}>
              <Label label={field.label}>
                <FormField
                  name={field.name}
                  control={control}
                  rules={field?.rules}
                  editable={field?.editable}
                  trigger={trigger}
                />
              </Label>
              <Separator />
            </React.Fragment>
          ))}
          <MobileField
            control={control}
            isVisible={isVisible}
            setIsVisible={setIsVisible}
            selectedPrefix={selectedPrefix}
            setSelectedPrefix={setSelectedPrefix}
            trigger={trigger}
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
        isDisabled={isDisabled}
        isLoading={status === StatusType.LOADING}
      />
      {Platform.OS === 'android' ? <Spacer spacing={40} /> : null}
      <DatePickerModal
        isVisible={isDatePickerVisible}
        selected={date}
        onSelect={(newDate) => {
          setDate(newDate);
          setValue('birthDate', formatDate(newDate));
        }}
        onDismiss={() => setDatePickerVisible(false)}
      />
      <ImagePicker
        ref={actionSheetRef}
        onDismiss={() => actionSheetRef.current?.hide()}
        profilePhoto={data?.profilePhoto}
        setWantsToClearPhoto={setWantsToClearPhoto}
      />
      <Toast config={toastConfig}/>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.grey[300],
    paddingHorizontal: 16,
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
