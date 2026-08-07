import { Impact } from '@backend/impacts/impact.entity';
import { IImpact } from '@shared/impacts';
import { addDays } from 'date-fns';

import { computeJournalAlignmentData } from './computeJournalAlignmentData';

describe('computeJournalAlignmentData()', () => {
  beforeEach(() => {
    // Required after Node 18.18: https://github.com/nodejs/node/issues/51048
    // https://stackoverflow.com/questions/77694957/typeerror-cannot-assign-to-read-only-property-performance-of-object-object
    Object.defineProperty(global, 'performance', {
      writable: true,
    });
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('no entries after alignmentEnrolledDate', () => {
    const now = new Date();
    const alignmentEnrolledDate = addDays(now, -14);
    const { missingJournalDateRanges } = computeJournalAlignmentData(
      [mockEntry({ date: addDays(now, -15) })],
      alignmentEnrolledDate,
    );
    expect(missingJournalDateRanges).toHaveLength(1);
    expect(missingJournalDateRanges[0]).toEqual([
      alignmentEnrolledDate,
      new Date(),
    ]);
  });

  test('one entry after alignmentEnrolledDate', () => {
    const now = new Date();
    const alignmentEnrolledDate = addDays(now, -28);
    const entryDate = addDays(alignmentEnrolledDate, 1);

    /*
     * alignmentEnrolledDate -> entryDate = 1 day
     * entryDate -> now = 27 days
     * Therefore the date range we return is [entryDate, now].
     */
    const { missingJournalDateRanges } = computeJournalAlignmentData(
      [mockEntry({ date: entryDate })],
      alignmentEnrolledDate,
    );
    expect(missingJournalDateRanges).toHaveLength(1);
    expect(missingJournalDateRanges[0]).toEqual([entryDate, new Date()]);
  });

  test('multiple date ranges', () => {
    const now = new Date();
    const alignmentEnrolledDate = addDays(now, -60);
    const entryDate1 = addDays(alignmentEnrolledDate, 15);
    const entryDate2 = addDays(alignmentEnrolledDate, 30);
    /*
     * enrollmentDate -> entryDate1 = 15 days
     * entryDate1 -> entryDate2 = 15 days
     * entryDate2 -> now = 30 days
     * Therefore we return 3 date ranges.
     */
    const { missingJournalDateRanges } = computeJournalAlignmentData(
      [mockEntry({ date: entryDate1 }), mockEntry({ date: entryDate2 })],
      alignmentEnrolledDate,
    );
    expect(missingJournalDateRanges).toHaveLength(3);
    expect(missingJournalDateRanges[0]).toEqual([
      alignmentEnrolledDate,
      entryDate1,
    ]);
    expect(missingJournalDateRanges[1]).toEqual([entryDate1, entryDate2]);
    expect(missingJournalDateRanges[2]).toEqual([entryDate2, new Date()]);
  });
});

const mockEntry = (attrs: Partial<IImpact>): IImpact => {
  return {
    token: Impact.generateToken(),
    ...attrs,
  } as any;
};
