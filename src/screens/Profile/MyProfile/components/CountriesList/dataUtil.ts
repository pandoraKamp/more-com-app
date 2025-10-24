import { Country } from "@types";
import { getCountriesData } from "./countriesData";

export const getCountries = (t: (key: string) => string): Country[] => {
  return getCountriesData(t);
};

export const getSectionedCountries = (countries: Country[]) => {
  const countriesMap = countries.reduce((accumulator, current) => {
    const firstLetter = current.name[0];
    const isSet = accumulator.has(firstLetter);

    if (isSet) {
      accumulator.get(firstLetter)?.push(current);
    } else {
      accumulator.set(firstLetter, [current]);
    }

    return accumulator;
  }, new Map<string, { name: string; dialCode: string; countryCode: string }[]>());

  return Array.from(countriesMap.keys())
    .sort((a, b) => a.localeCompare(b))
    .map((key) => ({
      title: key,
      data: countriesMap.get(key) ?? [],
    }));
};
