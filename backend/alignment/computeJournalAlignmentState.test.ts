import { Impact } from '@backend/impacts/impact.entity';
import {
  AlignmentState,
  DEFAULT_JOURNAL_THRESHOLD_DAYS,
} from '@shared/alignment';
import { IImpact } from '@shared/impacts';
import { addDays, addWeeks } from 'date-fns';
import { range } from 'lodash';

import { computeJournalAlignmentState } from './computeJournalAlignmentState';
import { EntryGenerator } from './test/EntryGenerator';

const yellowThresholdDays = DEFAULT_JOURNAL_THRESHOLD_DAYS;
const redThresholdDays = yellowThresholdDays * 2;

describe('computeJournalAlignmentState()', () => {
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

  test('No entries', () => {
    const beforeRedThreshold = addDays(new Date(), -(yellowThresholdDays + 1));
    expect(computeJournalAlignmentState([])).toBe(AlignmentState.RED);
    expect(computeJournalAlignmentState([], beforeRedThreshold)).toBe(
      AlignmentState.YELLOW,
    );
  });
  test('Ignores entries before alignmentEnrolledDate', () => {
    const now = new Date();
    expect(
      computeJournalAlignmentState(
        [
          mockEntry({ date: addWeeks(now, -8) }), // Ignored since it's before `alignmentEnrolledDate`.
          mockEntry({ date: addDays(now, -4) }),
        ],
        now,
      ),
    ).toBe(AlignmentState.GREEN);
  });

  test('green', () => {
    const generator = new EntryGenerator();

    // extra 8+8+3=19 days to skip the enrollment grace period (first 18 days)
    const allDayGaps = [8, 8, 3, ...range(yellowThresholdDays)];
    for (const daysSinceLastEntry of allDayGaps) {
      generator.addEntry(daysSinceLastEntry);
    }
    console.log(generator.entries());
    expect(
      computeJournalAlignmentState(
        generator.entries(),
        generator.enrollmentDate(),
      ),
    ).toBe(AlignmentState.GREEN);
  });

  test('yellow', () => {
    const generator = new EntryGenerator();

    const allDayGaps = [
      8,
      8,
      3,
      0,
      yellowThresholdDays - 1,
      yellowThresholdDays + 1,
    ];
    for (const daysSinceLastEntry of allDayGaps) {
      generator.addEntry(daysSinceLastEntry);
    }
    expect(
      computeJournalAlignmentState(
        generator.entries(),
        generator.enrollmentDate(),
      ),
    ).toBe(AlignmentState.YELLOW);
  });

  test('red', () => {
    const generator = new EntryGenerator();

    const allDayGaps = [8, 8, 3, 0, redThresholdDays - 1, redThresholdDays + 1];
    for (const daysSinceLastEntry of allDayGaps) {
      generator.addEntry(daysSinceLastEntry);
    }
    expect(
      computeJournalAlignmentState(
        generator.entries(),
        generator.enrollmentDate(),
      ),
    ).toBe(AlignmentState.RED);
  });
});

export const mockEntry = (attrs: Partial<IImpact>): IImpact => {
  return {
    token: Impact.generateToken(),
    ...attrs,
  } as any;
};
