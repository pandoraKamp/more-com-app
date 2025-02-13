export type Claims = {
  iss: string;
  nbf?: number;
  iat: number;
  exp: number;
  aud: string | string[];
  scope?: string[];
  amr?: string[];
  client_id?: string;
  sub: string;
  auth_time?: number;
  idp?: string;
  sid?: string; 
  jti?: string; 
};
