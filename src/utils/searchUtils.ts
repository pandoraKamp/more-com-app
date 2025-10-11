import { greeklishToGreekMap } from './letterMappings';

export const normalizeString = (text: string): string => {
  const withoutPunctuation = text.replace(/[.,\/#!$%\^&\*;:{}=?\-_`~()\s+]/g, '');
  const wordNormalized = withoutPunctuation.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const wordLowerCase = wordNormalized.toUpperCase();
  return wordLowerCase;
};

export const toGreek = (text: string): string => {
  let regexString, regex;

  if (typeof text === 'string' && text.length > 0) {
    greeklishToGreekMap.forEach((replacementItem) => {
      regexString = replacementItem.find;
      regex = new RegExp(regexString, 'g');
      text = text.replace(regex, replacementItem.replace);
    });
  }
  return text;
};

const greekToEnglishMap: { [key: string]: string } = {
  'Α': 'A', 'α': 'a',
  'Β': 'V', 'β': 'v',
  'Γ': 'G', 'γ': 'g',
  'Δ': 'D', 'δ': 'd',
  'Ε': 'E', 'ε': 'e',
  'Ζ': 'Z', 'ζ': 'z',
  'Η': 'H', 'η': 'h',
  'Θ': 'Th', 'θ': 'th',
  'Ι': 'I', 'ι': 'i',
  'Κ': 'K', 'κ': 'k',
  'Λ': 'L', 'λ': 'l',
  'Μ': 'M', 'μ': 'm',
  'Ν': 'N', 'ν': 'n',
  'Ξ': 'X', 'ξ': 'x',
  'Ο': 'O', 'ο': 'o',
  'Π': 'P', 'π': 'p',
  'Ρ': 'R', 'ρ': 'r',
  'Σ': 'S', 'σ': 's', 'ς': 's',
  'Τ': 'T', 'τ': 't',
  'Υ': 'Y', 'υ': 'y',
  'Φ': 'F', 'φ': 'f',
  'Χ': 'Ch', 'χ': 'ch',
  'Ψ': 'Ps', 'ψ': 'ps',
  'Ω': 'W', 'ω': 'w',
  ';': '?',
};

export const toEnglish = (text: string): string => {
  if (typeof text !== 'string' || text.length === 0) {
    return text;
  }

  let result = '';
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    result += greekToEnglishMap[char] || char;
  }

  return result;
};

