import { Country } from '@types';

export const VODAFONE_URL = '/tickets/vodafone-1-plus-1/';

// For cases where only countryCode is needed (no translation required)
export const countries = [
  {
    name: 'Greece',
    dialCode: '30',
    countryCode: 'GR',
    image: 'https://flagcdn.com/w320/gr.png',
  },
  {
    name: 'Belgium',
    dialCode: '32',
    countryCode: 'BE',
    image: 'https://flagcdn.com/w320/be.png',
  },
  {
    name: 'Bulgaria',
    dialCode: '359',
    countryCode: 'BG',
    image: 'https://flagcdn.com/w320/bg.png',
  },
  {
    name: 'Croatia',
    dialCode: '385',
    countryCode: 'HR',
    image: 'https://flagcdn.com/w320/hr.png',
  },
  {
    name: 'Cyprus',
    dialCode: '357',
    countryCode: 'CY',
    image: 'https://flagcdn.com/w320/cy.png',
  },
  {
    name: 'Netherlands',
    dialCode: '31',
    countryCode: 'NL',
    image: 'https://flagcdn.com/w320/nl.png',
  },
  {
    name: 'Romania',
    dialCode: '40',
    countryCode: 'RO',
    image: 'https://flagcdn.com/w320/ro.png',
  },
  {
    name: 'Portugal',
    dialCode: '351',
    countryCode: 'PT',
    image: 'https://flagcdn.com/w320/pt.png',
  },
  {
    name: 'Luxembourg',
    dialCode: '352',
    countryCode: 'LU',
    image: 'https://flagcdn.com/w320/lu.png',
  },
];

// Use this function when displaying country names (requires translation)
export const getCountries = (t: (key: string) => string): Country[] => [
  {
    name: t('Greece'),
    dialCode: '30',
    countryCode: 'GR',
    image: 'https://flagcdn.com/w320/gr.png',
  },
  {
    name: t('Belgium'),
    dialCode: '32',
    countryCode: 'BE',
    image: 'https://flagcdn.com/w320/be.png',
  },
  {
    name: t('Bulgaria'),
    dialCode: '359',
    countryCode: 'BG',
    image: 'https://flagcdn.com/w320/bg.png',
  },
  {
    name: t('Croatia'),
    dialCode: '385',
    countryCode: 'HR',
    image: 'https://flagcdn.com/w320/hr.png',
  },
  {
    name: t('Cyprus'),
    dialCode: '357',
    countryCode: 'CY',
    image: 'https://flagcdn.com/w320/cy.png',
  },
  {
    name: t('Netherlands'),
    dialCode: '31',
    countryCode: 'NL',
    image: 'https://flagcdn.com/w320/nl.png',
  },
  {
    name: t('Romania'),
    dialCode: '40',
    countryCode: 'RO',
    image: 'https://flagcdn.com/w320/ro.png',
  },
  {
    name: t('Portugal'),
    dialCode: '351',
    countryCode: 'PT',
    image: 'https://flagcdn.com/w320/pt.png',
  },
  {
    name: t('Luxembourg'),
    dialCode: '352',
    countryCode: 'LU',
    image: 'https://flagcdn.com/w320/lu.png',
  },
];

export const artSections = ['theatre', 'music', 'cinema', 'sports'];
