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
import SettingsLandingScreen from '@screens/Profile/AccountSettings/SettingsLandingScreen';
import ChangePassword from '@screens/Profile/AccountSettings/ChangePassword';
import OTPScreen from '@screens/Profile/AccountSettings/OTPScreen';
import HelpCenter from '@screens/Profile/Support/HelpCenter';
import SelectLanguage from '@screens/Profile/Settings/SelectLanguage';
import NotificationSettings from '@screens/Profile/Settings/NotificationSettings';
import LoginErrorScreen from '@screens/Profile/LoginErrorScreen';
import Notifications from '@screens/Profile/Settings/NotificationsScreen';
import SelectCountry from '@screens/Profile/Settings/SelectCountry';
import DeleteScreen from '@screens/Profile/AccountSettings/DeleteScreen';
import CountriesListScreen from '@screens/Profile/MyProfile/CountriesListScreen';
import CitiesListScreen from '@screens/Profile/MyProfile/CitiesListScreen';
import NotificationDetailsScreen from '@screens/Profile/Settings/NotificationDetailsScreen';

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
          name={PROFILE_ROUTES.ACCOUNT_SETTINGS}
          component={SettingsLandingScreen}
          options={{ animation: 'none' }}
        />
        <Stack.Screen
          name={PROFILE_ROUTES.CHANGE_PASSWORD}
          component={ChangePassword}
          options={{ animation: 'none' }}
        />
        <Stack.Screen name={PROFILE_ROUTES.OTP} component={OTPScreen} options={{ animation: 'none' }} />
        <Stack.Screen name={PROFILE_ROUTES.HELP_CENTER} component={HelpCenter} options={{ animation: 'none' }} />
        <Stack.Screen
          name={PROFILE_ROUTES.SELECT_LANGUAGE}
          component={SelectLanguage}
          options={{ animation: 'none' }}
        />
        <Stack.Screen
          name={PROFILE_ROUTES.NOTIFICATION_SETTINGS}
          component={NotificationSettings}
          options={{ animation: 'none' }}
        />
        <Stack.Screen name={PROFILE_ROUTES.DELETE} component={DeleteScreen} options={{ animation: 'none' }} />
        <Stack.Screen name={PROFILE_ROUTES.NOTIFICATIONS} component={Notifications} options={{ animation: 'none' }} />
        <Stack.Screen name={PROFILE_ROUTES.SELECT_COUNTRY} component={SelectCountry} options={{ animation: 'none' }} />
        <Stack.Screen
          name={PROFILE_ROUTES.COUNTRIES_LIST}
          component={CountriesListScreen}
          options={{ animation: 'none' }}
        />
        <Stack.Screen
          name={PROFILE_ROUTES.CITIES_LIST}
          component={CitiesListScreen}
          options={{ animation: 'none' }}
        />
        <Stack.Screen
          name={PROFILE_ROUTES.NOTIFICATION_DETAILS}
          component={NotificationDetailsScreen}
          options={{ animation: 'none' }}
        />
      </AuthenticatedNavigator>
    </FormProvider>
  );
}
