import { TOAST_POSITIONS, TOAST_TYPES } from '@components/toasts/toastTypes';
import { Platform } from 'react-native';

export const ProfileToastTypes = {
  [TOAST_TYPES.SUCCESS]: {
    type: TOAST_TYPES.SUCCESS,
    text1: 'Your changes were successfully saved!',
    position: TOAST_POSITIONS.TOP,
    topOffset: Platform.select({ ios: 20, android: 30 }),
    visibilityTime: 3000,
  },
  [TOAST_TYPES.ERROR]: {
    type: TOAST_TYPES.ERROR,
    text1: 'Something went wrong. Please try again.',
    position: TOAST_POSITIONS.TOP,
    topOffset: Platform.select({ ios: 20, android: 30 }),
    visibilityTime: 3000,
  },
};
export const SettingsToastTypes = {
  [TOAST_TYPES.SUCCESS]: {
    type: TOAST_TYPES.SUCCESS,
    text1: 'Language has been changed successfully!',
    position: TOAST_POSITIONS.TOP,
    topOffset: Platform.select({ ios: 84, android: 50 }),
    visibilityTime: 3000,
  },
  [TOAST_TYPES.ERROR]: {
    type: TOAST_TYPES.ERROR,
    text1: 'Something went wrong. Please try again.',
    position: TOAST_POSITIONS.TOP,
    topOffset: Platform.select({ ios: 84, android: 50 }),
    visibilityTime: 3000,
  },
};

export const HomeToastTypes = {
  [TOAST_TYPES.ERROR]: {
    type: TOAST_TYPES.ERROR,
    text1: 'Something went wrong. Please try again.',
    position: TOAST_POSITIONS.TOP,
    topOffset: Platform.select({ ios: 84, android: 50 }),
    visibilityTime: 3000,
  },
};

export const SearchToastTypes = {
  [TOAST_TYPES.ERROR]: {
    type: TOAST_TYPES.ERROR,
    text1: 'Something went wrong. Please try again.',
    position: TOAST_POSITIONS.TOP,
    topOffset: Platform.select({ ios: 84, android: 50 }),
    visibilityTime: 3000,
  },
};

export const EventDetailsToastTypes = {
  [TOAST_TYPES.SUCCESS]: {
    type: TOAST_TYPES.SUCCESS,
    position: TOAST_POSITIONS.TOP as 'top',
    // iOS needs to clear the status bar / Dynamic Island, otherwise the toast is hidden under it
    topOffset: Platform.select({ ios: 78, android: 50 }),
    visibilityTime: 3000,
  },
};

export const OrderDetailsToastTypes = {
  [TOAST_TYPES.SUCCESS]: {
    type: TOAST_TYPES.SUCCESS,
    position: TOAST_POSITIONS.TOP as 'top',
    topOffset: Platform.select({ ios: 78, android: 50 }),
    visibilityTime: 3000,
  },
  [TOAST_TYPES.ERROR]: {
    type: TOAST_TYPES.ERROR,
    text1: 'Something went wrong. Please try again.',
    position: TOAST_POSITIONS.TOP as 'top',
    topOffset: Platform.select({ ios: 78, android: 50 }),
    visibilityTime: 3000,
  },
};

export const QueueToastTypes = {
  [TOAST_TYPES.ERROR]: {
    type: TOAST_TYPES.ERROR,
    text1: 'Tickets are not available right now. Please try again in a moment.',
    position: TOAST_POSITIONS.TOP,
    topOffset: Platform.select({ ios: 84, android: 50 }),
    visibilityTime: 3000,
  },
};
