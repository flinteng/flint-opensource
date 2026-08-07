import { isEqual } from 'date-fns';

export const isEqualDateOrDateString = (d1: Date | string, d2: Date | string) =>
  isEqual(new Date(d1), new Date(d2));
