import { useUserStore } from '@store';
import axios from 'axios';
import { EventGroupResponse, HomeEventEntity } from '../types/events';

export const fetchHomeEvents = async () => {
  const language = useUserStore.getState().selectedLanguage?.code ?? 'en';
  const country = useUserStore.getState().selectedCountry ?? 'GR';

  try {
    const response = await axios.get<HomeEventEntity>('https://preview.more.com/_api/home/events', {
      params: {
        country: country,
        lang: language,
      },
    });
    return response.data;
  } catch (error) {
    console.log('failed to fetch homeEvents', error);
  }
};

export const fetchCarouselEvents = async () => {
  const language = useUserStore.getState().selectedLanguage?.code ?? 'en';
  const country = useUserStore.getState().selectedCountry ?? 'GR';

  try {
    const response = await axios.get<HomeEventEntity>('https://preview.more.com/_api/home/carousel-eventgroups', {
       params: {
        country: country,
        language: language,
      },
    });
    return response.data;
  } catch (error) {
    console.log('failed to fetch carouselEvents', error);
  }
};

export const fetchEventGroups = async () => {
  const language = useUserStore.getState().selectedLanguage?.code ?? 'en';
  const country = useUserStore.getState().selectedCountry ?? 'GR';

  try {
    const response = await axios.get<EventGroupResponse>('https://preview.more.com/_api/events/eventgroups', {
      params: {
        country: country,
        lang: language,
      },
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const fetchEventSettings = async () => {
  const language = useUserStore.getState().selectedLanguage?.code ?? 'en';
  const country = useUserStore.getState().selectedCountry ?? 'GR';

  try {
    const response = await axios.get<EventGroupResponse>('https://preview.more.com/_api/events/settings', {
      params: {
        country: country,
        lang: language,
      },
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const fetchHomeVenues = async () => {
  const language = useUserStore.getState().selectedLanguage?.code ?? 'en';
  const country = useUserStore.getState().selectedCountry ?? 'GR';

  try {
    const response = await axios.get<EventGroupResponse>('https://preview.more.com/_api/home/venues', {
      params: {
        country: country,
        lang: language,
      },
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const fetchVenues = async () => {
  const language = useUserStore.getState().selectedLanguage?.code ?? 'en';
  const country = useUserStore.getState().selectedCountry ?? 'GR';

  try {
    const response = await axios.get<EventGroupResponse>('https://preview.more.com/_api/venues', {
      params: {
        country: country,
        lang: language,
      },
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const fetchKeywords = async () => {
  const country = useUserStore.getState().selectedCountry ?? 'GR';

  try {
    const response = await axios.get<EventGroupResponse>('https://preview.more.com/_api/home/keywords', {
      params: {
        country: country,
      },
    });
    return response.data;
  } catch (error) {
    console.log(error);
  }
};
