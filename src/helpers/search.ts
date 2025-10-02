import dayjs from 'dayjs';
import { Entity, VenueEntity } from '../types/events';
import { SORTING_VALUES, TAG_COLOR_PAIRS } from '../constants/search';

export const getSelectedDates = (range) => {
  if (!range) return null;
  if (!range.startDate) return null;

  const start = dayjs(range.startDate);
  if (!range.endDate) return `${start.format('D MMM YYYY')}`;

  const end = dayjs(range.endDate);
  const sameMonth = start.month() === end.month() && start.year() === end.year();

  if (sameMonth) {
    return `${start.format('D')} - ${end.format('D MMM YYYY')}`;
  } else {
    if (start.format('D') === '1') return `${start.format('MMM')} - ${end.format('D MMM YYYY')}`;
    return `${start.format('D MMM')} - ${end.format('D MMM YYYY')}`;
  }
};

export const getSelectedAreas = (selectedAreas: string[], venues: Entity<VenueEntity>) => {
  if (!selectedAreas || selectedAreas.length === 0) return [];
  return selectedAreas.map((area) => (venues.byId[area] ? venues.byId[area].name : area));
};

export const getFormattedAreas = (selectedAreas: string[]) => {
  if (!selectedAreas || selectedAreas.length === 0) return null;
  return selectedAreas.map((area) => area.replace(/_/g, ' ')).join(', ');
};

export const getSelectedAccessibility = (
  hasSelectedParking: boolean,
  hasSelectedSeats: boolean,
  selectedAccessibility: {
    hasWheelchair: boolean;
    hasRestroom: boolean;
    hasRamps: boolean;
    hasEmergencyExits: boolean;
    hasElevator: boolean;
    hasParking: boolean;
    hasHearingAid: boolean;
    hasVisualAid: boolean;
    hasCompanion: boolean;
    hasServiceDogsAllowed: boolean;
    hasSubtitles: boolean;
  },
) => {
  // Count how many accessibility options are enabled (true)
  const accessibilityCount = Object.values(selectedAccessibility).filter((val) => val === true).length;

  let selected = accessibilityCount;
  if (hasSelectedParking) selected++;
  if (hasSelectedSeats) selected++;

  return selected !== 0 ? `${selected} selected` : null;
};

export const getFormattedStorting = (sorting: string) => {
  if (!sorting) return null;
  if (sorting === SORTING_VALUES.DEFAULT) return null;
  else return sorting;
};

export const getColorPairForTag = (tag: string) => {
  let hash = 0;
  for (let i = 0; i < tag.length; i++) {
    hash = tag.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % TAG_COLOR_PAIRS.length;
  return TAG_COLOR_PAIRS[index];
};
