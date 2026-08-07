export const initials = (name: string) => {
  const subNames = name.split(' ');
  const initials = subNames.map((s) => s.charAt(0).toUpperCase());
  return initials.join('');
};
