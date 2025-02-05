import { Country } from "@types";

const countriesFile = require('./countries.json') as Country[];

export const getSectionedCountries = () => {
  const countriesMap = countriesFile.reduce((accumulator, current) => {
    const isSet = accumulator.has(current.name[0]);

    if (isSet) {
      accumulator.get(current.name[0])?.push(current);
    } else {
      accumulator.set(current.name[0], [current]);
    }

    return accumulator;
  }, new Map<string, { name: string; dialCode: string; countryCode: string }[]>());

  return Array.from(countriesMap.keys()).map((key) => ({
    title: key,
    data: countriesMap.get(key) ?? [],
  }));
};
