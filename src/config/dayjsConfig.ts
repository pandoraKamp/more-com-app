import dayjs from 'dayjs';

// Import all locales you support
import 'dayjs/locale/el'; // Greek
import 'dayjs/locale/en'; // English
import 'dayjs/locale/bg'; // Bulgarian
import 'dayjs/locale/hr'; // Croatian
import 'dayjs/locale/nl'; // Dutch
import 'dayjs/locale/pt'; // Portuguese
import 'dayjs/locale/ro'; // Romanian
import 'dayjs/locale/fr'; // French (for Belgium/Luxembourg)
// Add more locales as needed based on your supported languages

// Import plugins if needed
import isoWeek from 'dayjs/plugin/isoWeek';

dayjs.extend(isoWeek);

export default dayjs;
