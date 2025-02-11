import { StatusType } from '@types';

export const ProfileToastTypes = {
  [StatusType.SUCCESS]: {
    type: 'success',
    text1: 'Your changes were successfully saved!🥳',
    position: 'top',
    topOffset: 100,
  },
  [StatusType.ERROR]: {
    type: 'error',
    text1: 'Oops! Something went wrong!😳',
    position: 'top',
    topOffset: 100,
  },
};
