export const dateTime = (value: string) =>
  new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
export const shortDate = (value: string) =>
  new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
export const localInput = (value = new Date().toISOString()) => {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
export const duration = (minutes: number | null) => {
  if (minutes === null) return '—';
  const rounded = Math.round(minutes);
  return rounded < 60 ? rounded + 'm' : Math.floor(rounded / 60) + 'h ' + (rounded % 60) + 'm';
};
export const incidentCode = (id: string) => 'INC-' + id.slice(-6).toUpperCase();
