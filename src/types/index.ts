export type AuthUser = {
  sub: string;
  name: string;
  given_name: string;
  family_name: string;
  preferred_username: string;
};

export type User = {
  id: string;
  userName: string;
  email: string;
  firstName: string;
  lastName: string;
  phonenumber?: string;
  birthDate?: string;
  isTellerUser: boolean;
  isVivaUser: boolean;
  culture: string;
  locale?: string;
  profilePhoto?: string;
  returnUrl?: string;
  siteapp?: string;
  country?: string;
  city?: string;
  update_profilePhoto?: boolean;
  update_email?: boolean;
};

export type Country = {
  name: string;
  countryCode: string;
  dialCode: string;
  image?: string;
};

export type City = {
  code: string;
  name: string;
};

export const StatusType = {
  IDLE: 'idle',
  LOADING: 'loading',
  SUCCESS: 'success',
  ERROR: 'error',
};

export const ImagePickerMode = {
  CAMERA: 'camera',
  GALLERY: 'gallery',
};

export type FormData = Pick<User, 'firstName' | 'lastName' | 'email' | 'phonenumber' | 'birthDate' | 'locale' | 'city'>;
