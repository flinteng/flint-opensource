import {
  formatDateRange,
  formatInteractions,
  formatNames,
} from './impact_entry.notifications';

describe('formatDateRange', () => {
  it('should return full date ranges when dates are not in the same month', async () => {
    const fromDate = new Date(2023, 0, 5);
    const toDate = new Date(2023, 1, 5);

    const formatted = formatDateRange(fromDate, toDate);
    expect(formatted).toEqual('Jan 5 2023 - Feb 5 2023');
  });

  it('should return full date ranges when dates are in the same month but not year', async () => {
    const fromDate = new Date(2022, 0, 5);
    const toDate = new Date(2023, 0, 10);

    const formatted = formatDateRange(fromDate, toDate);
    expect(formatted).toEqual('Jan 5 2022 - Jan 10 2023');
  });

  it('should return a shortened range when dates are in the same month', async () => {
    const fromDate = new Date(2023, 0, 5);
    const toDate = new Date(2023, 0, 10);

    const formatted = formatDateRange(fromDate, toDate);
    expect(formatted).toEqual('Jan 5-10 2023');
  });
});

describe('formatNames', () => {
  const name1 = 'Alice Apple';
  const name2 = 'Bob Button';
  const name3 = 'Carol Cranberry';
  it('should return a single name when there is just one user provided', async () => {
    expect(formatNames([name1])).toEqual(name1);
  });
  it('should return two names separated by an `and` when there are two names', async () => {
    expect(formatNames([name1, name2])).toEqual(`${name1} and ${name2}`);
  });
  it('should return names separated by commas, finishing with an and for the final name', async () => {
    expect(formatNames([name1, name2, name3])).toEqual(
      `${name1}, ${name2}, and ${name3}`,
    );
  });
});

describe('formatInteractions', () => {
  it('returns an empty string when there are no interactions', async () => {
    expect(formatInteractions(0, 0)).toEqual('');
  });
  it('shows singulars', async () => {
    const feedbackReceived = 1;
    const commentsReceived = 1;
    const interactions = formatInteractions(feedbackReceived, commentsReceived);
    expect(interactions).toContain('1 new piece of feedback');
    expect(interactions).toContain('1 new comment');
  });
  it('shows plurals', async () => {
    const feedbackReceived = 2;
    const commentsReceived = 2;
    const interactions = formatInteractions(feedbackReceived, commentsReceived);
    expect(interactions).toContain('2 new pieces of feedback');
    expect(interactions).toContain('2 new comments');
  });
});
