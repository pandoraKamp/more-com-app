import { Entity, VenueEntity } from '../types/events';

export const getSelectedAreas = (selectedAreas: string[], venues: Entity<VenueEntity>) => {
  if (!selectedAreas || selectedAreas.length === 0) return [];
  return selectedAreas.map((area) => (venues.byId[area] ? venues.byId[area].name : area));
};

export const getFormattedAreas = (selectedAreas: string[]) => {
  if (!selectedAreas || selectedAreas.length === 0) return null;
  return selectedAreas.map((area) => area.replace(/_/g, ' ')).join(', ');
};

export const groupByFirstLetter = (items: { id: string; name: string }[]) => {
  if (!items?.length) return [];

  const grouped = items.reduce((acc, item) => {
    const letter = item.name.charAt(0).toUpperCase();
    if (!acc[letter]) acc[letter] = [];
    acc[letter].push(item);
    return acc;
  }, {} as Record<string, { id: string; name: string }[]>);

  return Object.entries(grouped)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([title, data]) => ({
      title,
      data: data.sort((a, b) => a.name.localeCompare(b.name)),
    }));
};
