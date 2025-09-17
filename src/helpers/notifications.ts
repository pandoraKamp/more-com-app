// timeAgo.ts
type TFn = (text: string, params?: Record<string, any>) => string;

export function timeAgo(dateInput: Date | string | number, t: TFn): string {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) throw new Error(`Invalid date: ${dateInput}`);

  const diffMs = Math.max(0, Date.now() - d.getTime()); // keep non-negative
  const sec = Math.floor(diffMs / 1000);
  const min = Math.floor(diffMs / 60000);
  const hr = Math.floor(diffMs / 3600000);
  const day = Math.floor(diffMs / 86400000);

  if (sec < 60) return sec === 1 ? t('a second ago') : t('{count} seconds ago', { count: sec });
  if (min < 60) return min === 1 ? t('a minute ago') : t('{count} minutes ago', { count: min });
  if (hr < 24) return hr === 1 ? t('an hour ago') : t('{count} hours ago', { count: hr });
  if (day < 30) return day === 1 ? t('a day ago') : t('{count} days ago', { count: day });

  if (day < 365) {
    let months = Math.floor(day / 30);
    if (months === 12) months = 11; // match original cap-at-11 behavior
    return months === 1 ? t('a month ago') : t('{count} months ago', { count: months });
  }

  const years = Math.floor(day / 365);
  return years === 1 ? t('a year ago') : t('{count} years ago', { count: years });
}
