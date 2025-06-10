export const getSelectedAccessibility = (
  hasSelectedParking: boolean,
  hasSelectedSeats: boolean,
  selectedAccessibility: string[],
) => {
  let selected = selectedAccessibility.length;
  if (hasSelectedParking) selected++;
  if (hasSelectedSeats) selected++;
  return selected !== 0 ? `${selected} selected` : null;
};
