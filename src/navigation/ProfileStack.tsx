//Libraries
import React from 'react';
import { AuthenticatedNavigator } from '@navigation/MainNavigator';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { FormProvider, useForm } from 'react-hook-form';

//store
import { useAuthStore } from '@store';

// screens
import { Profile } from '@screens/Profile';
import MyProfile from '@screens/Profile/MyProfile';
import ImageVerification from '@screens/Profile/MyProfile/ImageVerification';
import SettingsLandingScreen from '@screens/Profile/AccountSettings/SettingsLandingScreen';
import ChangePassword from '@screens/Profile/AccountSettings/ChangePassword';
import OTPScreen from '@screens/Profile/AccountSettings/OTPScreen';
import PasswordCompletion from '@screens/Profile/AccountSettings/PasswordCompletion';
import HelpCenter from '@screens/Profile/Support/HelpCenter';
import GeneralSettings from '@screens/Profile/Settings/GeneralSettings';
import SelectLanguage from '@screens/Profile/Settings/SelectLanguage';
import Terms from '@screens/Profile/Settings/Terms';
import PrivacyNotice from '@screens/Profile/Settings/PrivacyNotice';
import NotificationSettings from '@screens/Profile/Settings/NotificationSettings';

const Stack = createNativeStackNavigator();

export default function ProfileStack() {
  const { isAuthenticated } = useAuthStore();

  const methods = useForm({
    defaultValues: {
      newPassword: '',
      otp: '',
    },
    shouldUnregister: true, 
  });

  return (
    <FormProvider {...methods}>
      <AuthenticatedNavigator isAuthenticated={isAuthenticated}>
        <Stack.Screen name="Profile" component={Profile} />
        <Stack.Screen name="MyProfile" component={MyProfile} />
        <Stack.Screen name="ImageVerification" component={ImageVerification} />
        <Stack.Screen name="AccountSettings" component={SettingsLandingScreen} />
        <Stack.Screen name="ChangePassword" component={ChangePassword} />
        <Stack.Screen name="OTP" component={OTPScreen} />
        <Stack.Screen name="PasswordCompletion" component={PasswordCompletion} />
        <Stack.Screen name="HelpCenter" component={HelpCenter} />
        <Stack.Screen name="GeneralSettings" component={GeneralSettings} />
        <Stack.Screen name="SelectLanguage" component={SelectLanguage} />
        <Stack.Screen name="NotificationSettings" component={NotificationSettings} />
        <Stack.Screen name="Terms" component={Terms} />
        <Stack.Screen name="PrivacyNotice" component={PrivacyNotice} />
      </AuthenticatedNavigator>
    </FormProvider>
  );
}
