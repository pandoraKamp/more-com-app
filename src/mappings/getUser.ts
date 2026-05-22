import { User } from "@types";

export const mapUserData = (data: any): User | undefined => {
  if (!data) return undefined;
  return {
    id: data.id,
    userName: data.userName,
    email: data.email,
    firstName: data.firstName,
    lastName: data.lastName,
    phonenumber: data.phonenumber,
    birthDate: data.birthDate,
    isTellerUser: data.isTellerUser,
    isVivaUser: data.isVivaUser,
    culture: data.culture,
    locale: data.locale,
    profilePhoto: data.profilePhoto,
    returnUrl: data.returnUrl,
    siteapp: data.siteapp,
    country: data.country,
    city: data.city,
  };
};
