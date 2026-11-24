import Config from 'react-native-config';
import type { ArtistResponse, ArtistEventGroupResponse } from '../api/artist';
import type { MappedEventMedia } from '../types/eventDetails';
import { IMAGE_EXTENSIONS, getYoutubeThumbnail } from './getEventDetails';

export interface MappedArtist {
  nodeId: number;
  title: string;
  profileImg: string | null;
  largeBannerGuid: string | null;
  description: string;
  followers: number;
  spotifyId: string | null;
  social: {
    website: string | null;
    facebook: string | null;
    instagram: string | null;
    tikTok: string | null;
    youTube: string | null;
    twitter: string | null;
  };
}

export interface MappedArtistEventGroup {
  code: string;
  title: string;
  dates: string;
  venue: string;
  imageUrl: string | null;
  url: string;
}

export function mapArtist(raw: ArtistResponse): MappedArtist {
  return {
    nodeId: raw.nodeId,
    title: raw.title,
    profileImg: raw.profileImg || null,
    largeBannerGuid: raw.largeBanner || null,
    description: raw.description ?? '',
    followers: raw.followers ?? 0,
    spotifyId: raw.spotifyId || null,
    social: {
      website: raw.websiteUrl || null,
      facebook: raw.facebookUrl || null,
      instagram: raw.instagramUrl || null,
      tikTok: raw.tikTokUrl || null,
      youTube: raw.youTubeUrl || null,
      twitter: raw.twitterUrl || null,
    },
  };
}

export function mapArtistEventGroups(raw: ArtistEventGroupResponse[]): MappedArtistEventGroup[] {
  return raw.map((item) => ({
    code: item.eventGroupId,
    title: item.title,
    dates: item.dates,
    venue: item.venue,
    imageUrl: item.image ? `${Config.BASE_URL_HOME}${item.image}` : null,
    url: item.url,
  }));
}

/** Artist media comes as plain URLs — split into the same shape MediaSection uses for events. */
export function mapArtistMedia(raw: string[]): MappedEventMedia {
  const images: MappedEventMedia['images'] = [];
  const videos: MappedEventMedia['videos'] = [];

  for (const url of raw ?? []) {
    if (!url) continue;
    if (/youtube\.com|youtu\.be/i.test(url)) {
      videos.push({ url, thumbnailUrl: getYoutubeThumbnail(url), title: '' });
    } else if (IMAGE_EXTENSIONS.test(url.split('?')[0])) {
      images.push({ url });
    }
  }

  return { images, videos };
}
