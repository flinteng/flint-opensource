import { AlignmentState } from '@shared/alignment';
import { IOneOnOne, ScheduleType } from '@shared/one-on-one';
import { addHours, isAfter } from 'date-fns';

const DAY_IN_HOURS = 24;
const YELLOW_THRESHOLD_DAYS = 9;

export const getOneOnOneYellowThreshold = (fastMode: boolean): number => {
  return fastMode ? 1 : YELLOW_THRESHOLD_DAYS * DAY_IN_HOURS;
};

export const computeOneOnOneAlignmentState = (
  schedule: ScheduleType,
  recentOneOnOnes: IOneOnOne[],
  alignmentEnrolledDate: Date,
  scheduleUpdatedDate?: Date,
  fastMode: boolean = false,
) => {
  const yellowThresholdHours = getOneOnOneYellowThreshold(fastMode);
  const redThresholdHours = yellowThresholdHours * 2;

  if (
    isAfter(alignmentEnrolledDate, addHours(new Date(), -yellowThresholdHours))
  ) {
    return AlignmentState.GREEN;
  }

  const mostRecentOneOnOne = recentOneOnOnes[0];
  if (schedule === ScheduleType.AD_HOC || !scheduleUpdatedDate) {
    if (!mostRecentOneOnOne) {
      return AlignmentState.RED;
    }

    if (
      isAfter(
        mostRecentOneOnOne.endedDate,
        addHours(new Date(), -yellowThresholdHours),
      )
    ) {
      return AlignmentState.GREEN;
    } else if (
      isAfter(
        mostRecentOneOnOne.endedDate,
        addHours(new Date(), -redThresholdHours),
      )
    ) {
      return AlignmentState.YELLOW;
    }
    return AlignmentState.RED;
  }

  // Recently updated schedule.
  if (
    isAfter(scheduleUpdatedDate, addHours(new Date(), -yellowThresholdHours))
  ) {
    return AlignmentState.GREEN;
  }

  if (!mostRecentOneOnOne) {
    return AlignmentState.RED;
  }

  const mostRecentEndedDate = mostRecentOneOnOne.endedDate;

  const scheduleMultiplier = schedule === ScheduleType.BIWEEKLY ? 2 : 1;

  const isGreen = isAfter(
    mostRecentEndedDate,
    addHours(new Date(), -yellowThresholdHours * scheduleMultiplier),
  );
  if (isGreen) {
    return AlignmentState.GREEN;
  }

  const isYellow = isAfter(
    mostRecentEndedDate,
    addHours(new Date(), -redThresholdHours * scheduleMultiplier),
  );
  if (isYellow) {
    return AlignmentState.YELLOW;
  }
  return AlignmentState.RED;
};
