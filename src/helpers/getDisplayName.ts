const nameExceptions: string[] = [
  'αποστολο',
  'στεφανο',
  'φιλλιπο',
  'φιλιππο',
  'θεοδωρο',
  'ευαγγελο',
  'αγγελο',
  'κωνσταντινο',
  'νικολαο',
  'χριστοφορο',
  'νικηφορο',
  'ιακωβο',
  'μαξιμο',
  'αλεξανδρο',
  'ηρακλειτο',
  'χαραλαμπο',
  'τηλεμαχο',
  'ομηρο',
  'χαριλαο',
  'προδρομο',
  'μενελαο',
  'τσακαλο',
  'νανο',
  'αγησιλαο',
  'πατροκλο',
  'χριστοδουλο',
  'δημοκριτο',
  'κλεοβουλο',
  'λεανδρο',
  'λυσανδρο',
  'δημοστρατο',
  'αναξιμανδρο',
];

/**
 * Convert a raw firstname into the display form.
 * Trims, lower-cases, splits on spaces or hyphens and maps each part.
 */
export const toDisplay = (firstname: string): string => {
  if (!firstname) return '';

  let f = firstname.trim().toLowerCase();

  // split by space first, if only one part then try hyphen
  let parts = f.split(' ').filter((p) => p.length > 0);
  if (parts.length === 1) {
    const hyphenParts = f.split('-').filter((p) => p.length > 0);
    if (hyphenParts.length > 1) parts = hyphenParts;
    // else leave as single part array
  }

  const mapped = parts.map((part) => mapName(part.trim()));
  return mapped.join(' ');
};

const mapName = (name: string): string => {
  if (!name) return '';

  const noAccents = removeGreekAccents(name);

  // replicate VB logic: if endsWith σ or ς and name.Length > 3 then special handling
  if ((noAccents.endsWith('σ') || noAccents.endsWith('ς')) && name.length > 3) {
    // secondToLast = noAccents(noAccents.Length - 2)
    const secondToLast = noAccents.charAt(noAccents.length - 2);
    if (secondToLast === 'ο') {
      const thirdToLast = noAccents.charAt(noAccents.length - 3);
      if (thirdToLast === 'ι') {
        // Char.ToUpper(name(0)) + name.Substring(1, name.Length - 3) + "ε"
        return capitalizeFirst(name.charAt(0)) + name.slice(1, name.length - 2) + 'ε';
        // note: VB: Substring(1, name.Length-3) -> slice(1, name.length-2)
      } else {
        // check exceptions against the base (without final sigma)
        const base = noAccents.substring(0, name.length - 1); // matches VB noAccents.Substring(0, name.Length - 1)
        if (nameExceptions.includes(base)) {
          return capitalizeFirst(name.charAt(0)) + name.slice(1, name.length - 2) + 'ε';
        } else {
          // Char.ToUpper(name(0)) + name.Substring(1, name.Length - 2)
          return capitalizeFirst(name.charAt(0)) + name.slice(1, name.length - 1);
        }
      }
    } else {
      // Char.ToUpper(name(0)) + name.Substring(1, name.Length - 2)
      return capitalizeFirst(name.charAt(0)) + name.slice(1, name.length - 1);
    }
  }

  // default: capitalize first, keep the rest as-is (original VB uses Substring(1, name.Length - 1))
  return capitalizeFirst(name.charAt(0)) + name.slice(1);
};

const capitalizeFirst = (ch: string): string => {
  return ch.toUpperCase();
};

/**
 * Remove Greek accents from text (handles both lower and upper accented characters).
 */
const removeGreekAccents = (text: string): string => {
  if (!text) return '';

  // iterate characters and replace accented characters with their base equivalents
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const c = text.charAt(i);
    switch (c) {
      case 'ά':
        out += 'α';
        break;
      case 'έ':
        out += 'ε';
        break;
      case 'ή':
        out += 'η';
        break;
      case 'ί':
      case 'ϊ':
      case 'ΐ':
        out += 'ι';
        break;
      case 'ό':
        out += 'ο';
        break;
      case 'ύ':
      case 'ϋ':
      case 'ΰ':
        out += 'υ';
        break;
      case 'ώ':
        out += 'ω';
        break;

      case 'Ά':
        out += 'Α';
        break;
      case 'Έ':
        out += 'Ε';
        break;
      case 'Ή':
        out += 'Η';
        break;
      case 'Ί':
      case 'Ϊ':
        out += 'Ι';
        break;
      case 'Ό':
        out += 'Ο';
        break;
      case 'Ύ':
      case 'Ϋ':
        out += 'Υ';
        break;
      case 'Ώ':
        out += 'Ω';
        break;

      default:
        out += c;
    }
  }

  return out;
};
