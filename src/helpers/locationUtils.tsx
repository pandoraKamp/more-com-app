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

const haversineDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371;
  const toRad = (value) => (value * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

export const getNearbyVenues = (venuesById, venueIds, userLocation, maxDistanceKm = 200) => {
  return venueIds
    .map((venueId) => {
      const venue = venuesById[venueId];
      const distance = haversineDistance(
        userLocation.latitude,
        userLocation.longitude,
        venue.latitude,
        venue.longitude,
      );
      return { ...venue, distance };
    })
    .filter((venue) => venue.distance <= maxDistanceKm)
    .sort((a, b) => a.distance - b.distance) //sort based on distance
    .slice(0, 3); //get the top 3 closest venues
};
