import { DAY_IN_MILLISECONDS } from '@shared/constants';

export const formatWeeksAgo = (date: Date) => {
  const millisAgo = Date.now() - new Date(date).getTime();
  const daysAgo = Math.ceil(millisAgo / DAY_IN_MILLISECONDS);
  const weeksAgo = Math.floor(daysAgo / 7);
  if (weeksAgo === 0) {
    return 'This week';
  } else if (weeksAgo === 1) {
    return 'Last week';
  } else {
    return `${weeksAgo} weeks ago`;
  }
};
