import { decode as base64Decode } from 'base-64';
import { Claims } from 'types/authentication';

export const getClaims = (token: string): Claims | null => {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const decodedPayload = base64Decode(base64);
    return JSON.parse(decodedPayload);
  } catch (error) {
    console.error('Invalid token', error);
    return null;
  }
};
