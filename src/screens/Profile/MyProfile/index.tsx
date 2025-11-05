import React, { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useForm } from 'react-hook-form';
import { ScrollView } from 'react-native-gesture-handler';
import { ActionSheetRef } from 'react-native-actions-sheet';
import Toast from 'react-native-toast-message';
import { useT } from '@transifex/react';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';

import { fetchUser, updateUser } from '@api';
import { formatDate, parseDate } from '../helpers/formUtils';

import { PrimaryButton } from '@components/buttons';
import Header from '../Header';
import Avatar from '../Avatar';
import Label from './Label';
import Separator from './Separator';
import DatePickerModal from './DatePickerModal';
import FormField from './FormField';
import DatePickerField from './DatePickerField';
import CountryField from './CountryField';
import MobileField from './MobileField';
import ImagePicker from './ImagePicker';
import Spacer from '@components/Spacer';
import { getToastConfig } from '@components/toasts/toastConfig';
import Container from '@components/Container';

import { useUserStore } from '@store';
import { useMutation, useQuery } from '@tanstack/react-query';

import { Country, StatusType, FormData, User } from '@types';
import { ProfileToastTypes } from '../../../constants/toast';
import { mapUserData } from '../../../mappings/getUser';

const countries = require('./components/CountriesList/countries.json') as Country[];

const MyProfile = ({ route }) => {
  const { setUser } = useUserStore();
  const { data: user, refetch } = useQuery({
    queryKey: ['user'],
    queryFn: fetchUser,
    retry: 2,
    onSuccess: (data) => {
      setUser(mapUserData(data));
    },
  });
  const {
    mutate,
    status: updateUserStatus,
    isLoading,
    isError: isApiError,
    isSuccess,
  } = useMutation<Partial<User>, Error, Partial<User>>((user) => updateUser(user), {
    onSuccess: () => {
      refetch();
      Toast.show(ProfileToastTypes['success']);
    },
    onError: () => {
      Toast.show(ProfileToastTypes['error']);
    },
  });
  const t = useT();
  const toastConfig = getToastConfig(t);

  const base64 = route?.params?.base64Image;
  const [localProfileImage, setLocalProfileImage] = useState<string | undefined>(undefined);
  const [isVisible, setIsVisible] = useState<boolean>(false);
  const [isCountryVisible, setIsCountryVisible] = useState<boolean>(false);
  const [isDatePickerVisible, setDatePickerVisible] = useState<boolean>(false);
  const [wantsToClearPhoto, setWantsToClearPhoto] = useState<boolean>(false);
  const [wantsToChangePhoto, setWantsToChangePhoto] = useState<boolean>(false);
  const [date, setDate] = useState(parseDate(user?.birthDate));
  const [prefix, number] = user?.phonenumber ? user.phonenumber.split(' ') : ['', ''];
  const [selectedPrefix, setSelectedPrefix] = useState<Country>(() => {
    return countries.find((c) => c.dialCode === prefix);
  });

  const [selectedCountry, setSelectedCountry] = useState<Country>(() => {
    return countries.find((c) => c.countryCode === user?.locale?.toUpperCase());
  });
  const actionSheetRef = useRef<ActionSheetRef>(null);

  const {
    control,
    handleSubmit,
    setValue,
    reset,
    trigger,
    formState: { isError, isDirty },
  } = useForm<FormData>({
    defaultValues: {
      firstName: user?.firstName ?? '',
      lastName: user?.lastName ?? '',
      email: user?.email ?? '',
      phonenumber: user?.phonenumber,
      birthDate: user?.birthDate ?? '',
      locale: user?.locale ?? 'GR',
    },
  });

  const isDisabled = isLoading || (!isDirty && !wantsToChangePhoto && !wantsToClearPhoto) || isError;

  useEffect(() => {
    setWantsToChangePhoto(!!base64);
    setLocalProfileImage(base64);
  }, [base64]);

  const profileImage =
    wantsToClearPhoto || localProfileImage === ''
      ? undefined
      : localProfileImage ||
        (user?.profilePhoto ? `data:image/png;base64,${user?.profilePhoto}` : undefined);

  const onSubmit = (formData: FormData) => {
    const updatedUser = {
      ...formData,
      update_profilePhoto: true,
      profilePhoto: profileImage,
    };

    // If clearing photo, set local image to empty string immediately to prevent flash
    if (wantsToClearPhoto) {
      setLocalProfileImage('');
    } else if (wantsToChangePhoto) {
      setLocalProfileImage(base64 || undefined);
    }

    mutate(updatedUser);
    setWantsToChangePhoto(false);
    setWantsToClearPhoto(false);
    reset(formData);
  };

  const contactFields = [
    {
      label: t('First Name'),
      name: 'firstName',
      placeholder:  t('First Name'),
      rules: {
        required: true,
      },
      editable: !isLoading,
    },
    {
      label: t('Last Name'),
      placeholder: t('Last Name'),
      name: 'lastName',
      rules: {
        required: true,
      },
      editable: !isLoading,
    },
    {
      label: t('Email'),
      name: 'email',
      editable: false,
      rules: {
        required: true,
        pattern: /[a-z0-9]+@[a-z]+.[a-z]{2,3}/,
      },
    },
  ];

  return (
    <>
      <Container hasPaddingBottom>
        <Header title={t('My account')} />
        <KeyboardAwareScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          enableOnAndroid={true}
          enableAutomaticScroll
          extraHeight={Platform.OS === 'android' ? 120 : 0}
          extraScrollHeight={Platform.OS === 'android' ? 120 : 0}
        >
          <View>
            <Avatar
              initials={`${user?.firstName?.[0] ?? ''}${user?.lastName?.[0] ?? ''}`}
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
                      placeholder={field?.placeholder}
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
                label={t('Date of Birth')}
                placeholder={t('DD/MM/YYYY')}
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
          </View>
          <PrimaryButton
            primaryLabel={t('Save')}
            onPress={handleSubmit(onSubmit)}
            isDisabled={isDisabled}
            isLoading={updateUserStatus === StatusType.LOADING}
          />
        </KeyboardAwareScrollView>
        <ImagePicker
          ref={actionSheetRef}
          onDismiss={() => actionSheetRef.current?.hide()}
          profilePhoto={user?.profilePhoto}
          setWantsToClearPhoto={setWantsToClearPhoto}
        />
        <Toast config={toastConfig} />
      </Container>
      <DatePickerModal
        isVisible={isDatePickerVisible}
        selected={date}
        onSelect={(newDate) => {
          setDate(newDate);
          setValue('birthDate', formatDate(newDate), { shouldDirty: true });
        }}
        onDismiss={() => setDatePickerVisible(false)}
      />
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
});

export default MyProfile;
