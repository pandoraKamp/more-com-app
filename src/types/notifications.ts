export type Entity<Type> = {
  byId: Type;
  ids: string[];
};

export type NotificationEntity = {
  id: number;
  content: ContentEntity;
  read: boolean;
  readPreview: boolean;
  dateSent: string;
};

export type ContentEntity = {
  title: string;
  body: string;
  buttonText: string;
  buttonUrl: string;
  bannerImageUrl: string;
  previewImageUrl: string;
  redirectImmediately: boolean;
  deeplinkURL: string;
};
