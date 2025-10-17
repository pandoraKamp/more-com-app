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
import LoginErrorScreen from '@screens/Profile/LoginErrorScreen';
import Notifications from '@screens/Profile/Settings/NotificationsScreen';
import SelectCountry from '@screens/Profile/Settings/SelectCountry';

import { PROFILE_ROUTES } from '../constants/routes';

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
      <AuthenticatedNavigator isAuthenticated={isAuthenticated} tabName={PROFILE_ROUTES.PROFILE}>
        <Stack.Screen
          name={PROFILE_ROUTES.PROFILE}
          component={Profile}
          options={{
            animation: 'none',
          }}
        />
        <Stack.Screen name={PROFILE_ROUTES.LOGIN_ERROR} component={LoginErrorScreen} options={{ animation: 'none' }} />
        <Stack.Screen name={PROFILE_ROUTES.MY_PROFILE} component={MyProfile} options={{ animation: 'none' }} />
        <Stack.Screen
          name={PROFILE_ROUTES.IMAGE_VERIFICATION}
          component={ImageVerification}
          options={{ animation: 'none' }}
        />
        <Stack.Screen
          name={PROFILE_ROUTES.ACCOUNT_SETTINGS}
          component={SettingsLandingScreen}
          options={{ animation: 'fade' }}
        />
        <Stack.Screen
          name={PROFILE_ROUTES.CHANGE_PASSWORD}
          component={ChangePassword}
          options={{ animation: 'none' }}
        />
        <Stack.Screen name={PROFILE_ROUTES.OTP} component={OTPScreen} options={{ animation: 'none' }} />
        <Stack.Screen
          name={PROFILE_ROUTES.PASSWORD_COMPLETION}
          component={PasswordCompletion}
          options={{ animation: 'none' }}
        />
        <Stack.Screen name={PROFILE_ROUTES.HELP_CENTER} component={HelpCenter} options={{ animation: 'none' }} />
        <Stack.Screen
          name={PROFILE_ROUTES.GENERAL_SETTINGS}
          component={GeneralSettings}
          options={{ animation: 'none' }}
        />
        <Stack.Screen
          name={PROFILE_ROUTES.SELECT_LANGUAGE}
          component={SelectLanguage}
          options={{ animation: 'none' }}
        />
        <Stack.Screen
          name={PROFILE_ROUTES.NOTIFICATION_SETTINGS}
          component={NotificationSettings}
          options={{ animation: 'fade' }}
        />
        <Stack.Screen name={PROFILE_ROUTES.TERMS} component={Terms} options={{ animation: 'none' }} />
        <Stack.Screen name={PROFILE_ROUTES.PRIVACY_NOTICE} component={PrivacyNotice} options={{ animation: 'none' }} />
        <Stack.Screen name={PROFILE_ROUTES.NOTIFICATIONS} component={Notifications} options={{ animation: 'none' }} />
        <Stack.Screen name={PROFILE_ROUTES.SELECT_COUNTRY} component={SelectCountry} options={{ animation: 'none' }} />
      </AuthenticatedNavigator>
    </FormProvider>
  );
}
