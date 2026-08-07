import { DateBucket } from '@shared/analytics';

import { bucketEntries } from './bucketEntries';

describe('bucketEntries', () => {
  test('entryCounts for first week only', () => {
    const dateBuckets = createDateBuckets();
    const entryDates = [
      dateBuckets[0].startDate,
      new Date('2024-07-24T13:40:17.225Z'),
    ];

    bucketEntries(dateBuckets, entryDates);

    expect(entryCountsOf(dateBuckets)).toStrictEqual([2, 0, 0, 0, 0, 0]);
  });

  test('entryCounts for middle week only', () => {
    const dateBuckets = createDateBuckets();
    const entryDates = [
      dateBuckets[3].startDate,
      new Date('2024-08-14T13:40:17.225Z'),
    ];

    bucketEntries(dateBuckets, entryDates);

    expect(entryCountsOf(dateBuckets)).toStrictEqual([0, 0, 0, 2, 0, 0]);
  });

  test('entryCounts for latest week only', () => {
    const dateBuckets = createDateBuckets();
    const entryDates = [
      dateBuckets[dateBuckets.length - 1].startDate,
      new Date('2024-08-28T13:40:17.225Z'),
    ];

    bucketEntries(dateBuckets, entryDates);

    expect(entryCountsOf(dateBuckets)).toStrictEqual([0, 0, 0, 0, 0, 2]);
  });

  test('entryCounts for every week', () => {
    const dateBuckets = createDateBuckets();
    const entryDates = [
      new Date('2024-07-24T13:40:17.225Z'),
      new Date('2024-07-31T13:40:17.225Z'),
      new Date('2024-08-07T13:40:17.225Z'),
      new Date('2024-08-14T13:40:17.225Z'),
      new Date('2024-08-21T13:40:17.225Z'),
      new Date('2024-08-28T13:40:17.225Z'),
    ];

    bucketEntries(dateBuckets, entryDates);

    expect(entryCountsOf(dateBuckets)).toStrictEqual([1, 1, 1, 1, 1, 1]);
  });

  test('entryCounts for every week from different users/teams', () => {
    const dateBuckets = createDateBuckets();

    bucketEntries(dateBuckets, [new Date('2024-07-24T13:40:17.225Z')]);
    bucketEntries(dateBuckets, [new Date('2024-07-31T13:40:17.225Z')]);
    bucketEntries(dateBuckets, [new Date('2024-08-07T13:40:17.225Z')]);
    bucketEntries(dateBuckets, [new Date('2024-08-14T13:40:17.225Z')]);
    bucketEntries(dateBuckets, [new Date('2024-08-21T13:40:17.225Z')]);
    bucketEntries(dateBuckets, [new Date('2024-08-28T13:40:17.225Z')]);

    expect(entryCountsOf(dateBuckets)).toStrictEqual([1, 1, 1, 1, 1, 1]);
  });
});

const createDateBuckets = () => {
  const bucket1 = {
    startDate: new Date('2024-07-22T04:00:00.000Z'),
    entryCount: 0,
  };
  const bucket2 = {
    startDate: new Date('2024-07-29T04:00:00.000Z'),
    entryCount: 0,
  };
  const bucket3 = {
    startDate: new Date('2024-08-05T04:00:00.000Z'),
    entryCount: 0,
  };
  const bucket4 = {
    startDate: new Date('2024-08-12T04:00:00.000Z'),
    entryCount: 0,
  };
  const bucket5 = {
    startDate: new Date('2024-08-19T04:00:00.000Z'),
    entryCount: 0,
  };
  const bucket6 = {
    startDate: new Date('2024-08-26T04:00:00.000Z'),
    entryCount: 0,
  };
  return [bucket1, bucket2, bucket3, bucket4, bucket5, bucket6];
};

const entryCountsOf = (dateBuckets: DateBucket[]) =>
  dateBuckets.map((bucket) => bucket.entryCount);
