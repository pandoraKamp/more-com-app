import React, { useEffect, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { ScrollView } from 'react-native-gesture-handler';
import { Theme } from '@theme';
import { User } from '@types';
import { fetchUser, updateUser } from '@api';
import { PrimaryButton } from '@components/buttons';
import Header from '../components/Header';
import Avatar from '../components/Avatar';
import Label from './Label';
import Separator from './Separator';
import PhoneSelectModal from './PhoneSelectModal';
import DatePickerModal from './DatePickerModal';
import FormField from './FormField';
import Spacer from '@components/Spacer';
import DatePickerField from './DatePickerField';
import { formatDate, parseDate, parsePhoneNumber } from '../helpers/formUtils';
import { MoreIcons } from '@components/icons';

type FormData = Pick<User, 'firstName' | 'lastName' | 'email' | 'phonenumber' | 'birthDate' | 'country'>;

export default function MyProfile() {
  const [isVisible, setIsVisible] = useState<boolean>(false);
  const [hasAreaCodes, setHasAreaCodes] = useState<boolean>(false);
  const [isDatePickerVisible, setDatePickerVisible] = useState<boolean>(false);
  const updateUserProfile = useMutation((user: Partial<User>) => updateUser(user));
  const { data } = useQuery<User | undefined, Error>(['user'], fetchUser);
  const formFields = ['firstName', 'lastName', 'email', 'phonenumber', 'birthDate', 'country'];
  const [date, setDate] = useState(parseDate(data?.birthDate));
  const { areaCode, number } = parsePhoneNumber(data?.phonenumber || '');
  const [selectedPrefix, setSelectedPrefix] = useState<
    { name: string; dialCode: string; countryCode: string } | undefined
  >(areaCode ? { name: '', dialCode: areaCode, countryCode: '' } : undefined);

  const {
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, dirtyFields },
  } = useForm<FormData>({
    defaultValues: {
      firstName: data?.firstName ?? '',
      lastName: data?.lastName ?? '',
      email: data?.email ?? '',
      phonenumber: number ?? '',
      birthDate: data?.birthDate ?? '',
      country: data?.country ?? 'EN',
    },
  });

  useEffect(() => {
    if (data) {
      const { areaCode, number } = parsePhoneNumber(data.phonenumber || '');
      setSelectedPrefix(areaCode ? { name: '', dialCode: areaCode, countryCode: '' } : undefined);

      reset({
        firstName: data.firstName ?? '',
        lastName: data.lastName ?? '',
        email: data.email ?? '',
        phonenumber: number,
        birthDate: data.birthDate ?? '',
        country: data.country ?? 'EN',
      });
    }
  }, [data, reset]);

  const onSubmit = (formData: FormData) => {
    const fullPhoneNumber =
      selectedPrefix?.dialCode && formData.phonenumber
        ? `${selectedPrefix?.dialCode} ${formData.phonenumber}`
        : formData.phonenumber;

    const updatedFormData = {
      ...formData,
      phonenumber: fullPhoneNumber,
    };

    updateUserProfile.mutate(updatedFormData);
  };

  const isDirty = formFields.map((field) => dirtyFields[field]).some(Boolean);
  console.log({ hasAreaCodes });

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
            {selectedPrefix || data?.phonenumber ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end' }}>
                <Pressable
                  onPress={() => {
                    setIsVisible(true);
                    setHasAreaCodes(true);
                  }}
                >
                  <Text style={styles.placeholder}>{`+${selectedPrefix?.dialCode}`}</Text>
                </Pressable>
                <Spacer spacing={4} horizontal />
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
              </View>
            ) : (
              <Pressable
                onPress={() => {
                  setIsVisible(true);
                  setHasAreaCodes(true);
                }}
              >
                <Text style={[styles.placeholder, { color: Theme.colors.darkBlue[100] }]}>Mobile number</Text>
              </Pressable>
            )}
          </Label>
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
          <Label label="Country">
            <Pressable onPress={() => setIsVisible(true)}>
              <MoreIcons name={'chevron-right'} size={24} color={Theme.colors.darkBlue[900]} />
            </Pressable>
          </Label>
        </View>
      </ScrollView>
      <PrimaryButton primaryLabel="Save" onPress={handleSubmit(onSubmit)} isDisabled={!isDirty && !!errors} />
      <PhoneSelectModal
        isVisible={isVisible}
        hasAreaCodes={hasAreaCodes}
        onClose={() => {
          setIsVisible(false);
          setHasAreaCodes(false);
        }}
        selectedPrefix={selectedPrefix}
        setSelectedPrefix={setSelectedPrefix}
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
    paddingVertical: 8,
    fontSize: 16,
    fontWeight: Theme.fonts.fontWeight.regular,
  },
});
