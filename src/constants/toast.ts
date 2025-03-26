import { TOAST_POSITIONS, TOAST_TYPES } from '@components/toasts/toastTypes';
import { StatusType } from '@types';

export const ProfileToastTypes = {
  [TOAST_TYPES.SUCCESS]: {
    type: TOAST_TYPES.SUCCESS,
    text1: 'Your changes were successfully saved!',
    position: TOAST_POSITIONS.TOP,
    topOffset: 100,
  },
  [TOAST_TYPES.ERROR]: {
    type: TOAST_TYPES.ERROR,
    text1: 'Something went wrong. Please try again.',
    position: TOAST_POSITIONS.TOP,
    topOffset: 100,
  },
  [TOAST_TYPES.INFO]: {
    type: TOAST_TYPES.INFO,
    text1: 'Language has been changed successfully!',
    position: TOAST_POSITIONS.BOTTOM,
    bottomOffset: 33,
  },
};
