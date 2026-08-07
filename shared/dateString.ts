export function dateString(dateTime: string | Date) {
  if (dateTime instanceof Date) {
    dateTime = dateTime.toISOString();
  }

  return dateTime ? dateTime.split('T')[0] : '';
}
