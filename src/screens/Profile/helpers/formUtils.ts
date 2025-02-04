export const formatDate = (date) => {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0'); 
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
};

export const parseDate = (value) => {
  if (!value) return null; 
  if (value instanceof Date) return value;
  if (typeof value !== 'string') return null;

  const dateParts = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (dateParts) {
    const [, day, month, year] = dateParts;
    const parsedDate = new Date(`${year}-${month}-${day}T00:00:00Z`); 
    return isNaN(parsedDate.getTime()) ? null : parsedDate;
  }

  const parsedDate = new Date(value);
  return isNaN(parsedDate.getTime()) ? null : parsedDate;
};

export const parsePhoneNumber = (phone: string) => {
  if (!phone || typeof phone !== 'string') return { areaCode: '', number: '' };

  const parts = phone.trim().split(/\s+/);
  const areaCode = parts[0] || ''; 
  const number = parts.slice(1).join('') || '';

  return { areaCode, number };
};
