import Config from 'react-native-config';

import {
  ALLWYN_FEELING_KEYS,
  ALLWYN_LANDING_PATH,
  REEL_BASE,
  REEL_FEELINGS,
  REEL_HOME,
  REEL_ROW,
} from '../../../constants/allwynBanner';

/**
 * Wraps a reel index to the feeling it shows (0 … REEL_FEELINGS - 1)
 */
export const toFeelingIndex = (index: number): number => ((index % REEL_FEELINGS) + REEL_FEELINGS) % REEL_FEELINGS;

/**
 * Pulls a dragged reel position a little towards the nearest row
 */
export const magnetToRow = (value: number): number => {
  const nearest = Math.round(value);
  const distance = value - nearest;
  return nearest + Math.sign(distance) * 0.5 * Math.pow(Math.abs(distance) * 2, 2);
};

/**
 * Reel index of the same feeling in the copy the reel rests on
 */
export const toRestingIndex = (index: number): number => toFeelingIndex(Math.round(index)) + REEL_HOME;

/**
 * Steps from the current reel index to a feeling: forward by up to two rows, or back by one
 */
export const stepsToFeeling = (current: number, feelingIndex: number): number => {
  let delta = toFeelingIndex(feelingIndex) - toFeelingIndex(current);
  if (delta > 2) delta -= REEL_FEELINGS;
  if (delta < -1) delta += REEL_FEELINGS;
  return delta;
};

/**
 * Keeps a dragged reel position inside the copies of the feelings that are rendered
 */
export const keepInsideReel = (value: number): number => {
  let next = value;
  while (next < REEL_HOME - 2.5) next += REEL_FEELINGS;
  while (next > REEL_HOME + REEL_FEELINGS + 1.5) next -= REEL_FEELINGS;
  return next;
};

/**
 * Feeling under a touch, from its y offset inside the reel window
 */
export const feelingAtOffset = (offsetY: number, scale: number, position: number): number => {
  const row = Math.floor((offsetY - REEL_BASE * scale) / (REEL_ROW * scale));
  return toFeelingIndex(Math.round(position) + row);
};

/**
 * Share (0 … 1) of a view's height that is inside the screen
 */
export const getVisibleRatio = (y: number, height: number, screenHeight: number): number => {
  const visible = Math.max(0, Math.min(y + height, screenHeight) - Math.max(y, 0));
  return visible / height;
};

/**
 * Landing page URL for a feeling, e.g. https://moreapp.more.com/gr-el/tickets/feel-it-all/#feel-curiosity
 */
export const buildAllwynLandingUrl = (country: string, languageCode: string | undefined, feelingIndex: number) => {
  const locale = `${country.toLowerCase()}-${languageCode}`;
  return `${Config.MINI_SITE_URL}/${locale}${ALLWYN_LANDING_PATH}#feel-${ALLWYN_FEELING_KEYS[feelingIndex]}`;
};
