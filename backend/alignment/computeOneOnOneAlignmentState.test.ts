import { OneOnOne } from '@backend/one-on-one/one-on-one.entity';
import { AlignmentState } from '@shared/alignment';
import {
  IActionItem,
  IAgendaItem,
  IOneOnOne,
  ScheduleType,
} from '@shared/one-on-one';
import { addDays, addMonths } from 'date-fns';

import {
  computeOneOnOneAlignmentState,
  getOneOnOneYellowThreshold,
} from './computeOneOnOneAlignmentState';

const oneYearAgo = addMonths(new Date(), -12);

const yellowThresholdDays = getOneOnOneYellowThreshold(false) / 24;
const redThresholdDays = yellowThresholdDays * 2;
describe('computeOneOnOneAlignmentState()', () => {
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

  test('Current time is within enrollment grace period', () => {
    const withinGracePeriodDate = addDays(
      new Date(),
      -(yellowThresholdDays - 1),
    );
    expect(
      computeOneOnOneAlignmentState(
        ScheduleType.AD_HOC,
        [],
        withinGracePeriodDate,
      ),
    ).toEqual(AlignmentState.GREEN);
  });

  test('Ad hoc schedule with no recent 1-on-1s', () => {
    const pastRedThreshold = mockOneOnOne({
      endedDate: addDays(new Date(), -(redThresholdDays + 1)),
    });

    expect(
      computeOneOnOneAlignmentState(ScheduleType.AD_HOC, [], oneYearAgo),
    ).toEqual(AlignmentState.RED);
    expect(
      computeOneOnOneAlignmentState(ScheduleType.WEEKLY, [], oneYearAgo),
    ).toEqual(AlignmentState.RED);
    expect(
      computeOneOnOneAlignmentState(
        ScheduleType.AD_HOC,
        [pastRedThreshold],
        oneYearAgo,
      ),
    ).toEqual(AlignmentState.RED);
    expect(
      computeOneOnOneAlignmentState(
        ScheduleType.WEEKLY,
        [pastRedThreshold],
        oneYearAgo,
      ),
    ).toEqual(AlignmentState.RED);
  });

  test('Ad hoc schedule with 1-on-1s past yellow threshold', () => {
    const pastYellowThreshold = mockOneOnOne({
      endedDate: addDays(new Date(), -(yellowThresholdDays + 1)),
    });

    expect(
      computeOneOnOneAlignmentState(
        ScheduleType.AD_HOC,
        [pastYellowThreshold],
        oneYearAgo,
      ),
    ).toEqual(AlignmentState.YELLOW);
    expect(
      computeOneOnOneAlignmentState(
        ScheduleType.WEEKLY,
        [pastYellowThreshold],
        oneYearAgo,
      ),
    ).toEqual(AlignmentState.YELLOW);
  });

  test('Ad hoc schedule with 1-on-1s before yellow threshold', () => {
    const beforeYellowThreshold = mockOneOnOne({
      endedDate: addDays(new Date(), -(yellowThresholdDays - 1)),
    });

    expect(
      computeOneOnOneAlignmentState(
        ScheduleType.AD_HOC,
        [beforeYellowThreshold],
        oneYearAgo,
      ),
    ).toEqual(AlignmentState.GREEN);
    expect(
      computeOneOnOneAlignmentState(
        ScheduleType.WEEKLY,
        [beforeYellowThreshold],
        oneYearAgo,
      ),
    ).toEqual(AlignmentState.GREEN);
  });

  test('Updated schedule before yellow threshold is GREEN', () => {
    const beforeYellowThreshold = addDays(
      new Date(),
      -(yellowThresholdDays - 1),
    );

    expect(
      computeOneOnOneAlignmentState(
        ScheduleType.WEEKLY,
        [],
        beforeYellowThreshold,
      ),
    ).toEqual(AlignmentState.GREEN);
  });

  test('Weekly schedule with no 1-on-1s enrolled after grace period is RED', () => {
    expect(
      computeOneOnOneAlignmentState(
        ScheduleType.WEEKLY,
        [],
        oneYearAgo,
        oneYearAgo,
      ),
    ).toEqual(AlignmentState.RED);
  });

  test('Weekly schedule with 1-on-1s ending before yellow threshold is GREEN', () => {
    const beforeYellowThreshold = mockOneOnOne({
      endedDate: addDays(new Date(), -(yellowThresholdDays - 1)),
    });

    expect(
      computeOneOnOneAlignmentState(
        ScheduleType.WEEKLY,
        [beforeYellowThreshold],
        oneYearAgo,
        oneYearAgo,
      ),
    ).toEqual(AlignmentState.GREEN);
  });

  test('Weekly schedule with 1-on-1s ending before red threshold is YELLOW', () => {
    const beforeYellowThreshold = mockOneOnOne({
      endedDate: addDays(new Date(), -(redThresholdDays - 1)),
    });

    expect(
      computeOneOnOneAlignmentState(
        ScheduleType.WEEKLY,
        [beforeYellowThreshold],
        oneYearAgo,
        oneYearAgo,
      ),
    ).toEqual(AlignmentState.YELLOW);
  });
  test('Weekly schedule with 1-on-1s ending after red threshold is RED', () => {
    const atRedThreshold = mockOneOnOne({
      endedDate: addDays(new Date(), -redThresholdDays),
    });

    expect(
      computeOneOnOneAlignmentState(
        ScheduleType.WEEKLY,
        [atRedThreshold],
        oneYearAgo,
        oneYearAgo,
      ),
    ).toEqual(AlignmentState.RED);
  });

  test('Biweekly schedule with no 1-on-1s enrolled after grace period is RED', () => {
    expect(
      computeOneOnOneAlignmentState(
        ScheduleType.BIWEEKLY,
        [],
        oneYearAgo,
        oneYearAgo,
      ),
    ).toEqual(AlignmentState.RED);
  });

  test('Biweekly schedule with 1-on-1s ending before yellow threshold is GREEN', () => {
    const beforeYellowThreshold = mockOneOnOne({
      endedDate: addDays(new Date(), -(yellowThresholdDays * 2 - 1)),
    });

    expect(
      computeOneOnOneAlignmentState(
        ScheduleType.BIWEEKLY,
        [beforeYellowThreshold],
        oneYearAgo,
        oneYearAgo,
      ),
    ).toEqual(AlignmentState.GREEN);
  });

  test('Biweekly schedule with 1-on-1s ending before red threshold is YELLOW', () => {
    const beforeRedThreshold = mockOneOnOne({
      endedDate: addDays(new Date(), -(redThresholdDays * 2 - 1)),
    });

    expect(
      computeOneOnOneAlignmentState(
        ScheduleType.BIWEEKLY,
        [beforeRedThreshold],
        oneYearAgo,
        oneYearAgo,
      ),
    ).toEqual(AlignmentState.YELLOW);
  });

  test('Biweekly schedule with 1-on-1s ending after red threshold is RED', () => {
    const atRedThreshold = mockOneOnOne({
      endedDate: addDays(new Date(), -redThresholdDays * 2),
    });

    expect(
      computeOneOnOneAlignmentState(
        ScheduleType.BIWEEKLY,
        [atRedThreshold],
        oneYearAgo,
        oneYearAgo,
      ),
    ).toEqual(AlignmentState.RED);
  });
});

const mockOneOnOne = (
  attrs: Partial<IOneOnOne>,
  agenda: IAgendaItem[] = [],
  actionItems: IActionItem[] = [],
): IOneOnOne => {
  return {
    token: OneOnOne.generateToken(),
    ...attrs,
    agenda,
    actionItems,
  } as any;
};
