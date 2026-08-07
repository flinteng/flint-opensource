import { ReviewCycleEventType } from '@shared/review-cycles';

import {
  managerReviewEventDates,
  peerEventDates,
  selfReviewEventDates,
} from './scheduling';

describe('scheduling', () => {
  describe('peerEventDates', () => {
    test('disabled', async () => {
      const dates = peerEventDates({ peerReviewCycleEnabled: false });
      expect(dates).toHaveLength(0);
    });
  });
  describe('selfReviewEventDates', () => {
    test('disabled', async () => {
      const dates = selfReviewEventDates({
        selfReflectionCycleEnabled: false,
      });
      expect(dates).toHaveLength(0);
    });
    test('overdue reminder after weekend', async () => {
      const dates = selfReviewEventDates({
        selfReflectionCycleEnabled: true,
        selfReviewStartDate: new Date('2024-07-22 23:59:59.999Z'),
        selfReviewEndDate: new Date('2024-07-25 23:59:59.999Z'),
      });
      expect(dates).toHaveLength(4);

      expect(dates[0].date).toEqual(new Date('2024-07-22 23:59:59.999Z'));
      expect(dates[0].types).toEqual([ReviewCycleEventType.START_SELF_REVIEWS]);

      expect(dates[1].date).toEqual(new Date('2024-07-23 23:59:59.999Z'));
      expect(dates[1].types).toEqual([
        ReviewCycleEventType.SELF_REVIEW_REMINDER,
      ]);

      expect(dates[2].date).toEqual(new Date('2024-07-25 23:59:59.999Z'));
      expect(dates[2].types).toEqual([
        ReviewCycleEventType.SELF_REVIEW_DUE_REMINDER,
      ]);

      expect(dates[3].date).toEqual(new Date('2024-07-29 23:59:59.999Z'));
      expect(dates[3].types).toEqual([
        ReviewCycleEventType.SELF_REVIEW_OVERDUE_REMINDER,
      ]);
    });
    test('first reminder skipped for short cycle', async () => {
      const dates = selfReviewEventDates({
        selfReflectionCycleEnabled: true,
        selfReviewStartDate: new Date('2024-07-22 23:59:59.999Z'),
        selfReviewEndDate: new Date('2024-07-24 23:59:59.999Z'),
      });

      expect(dates).toHaveLength(3);

      expect(dates[0].date).toEqual(new Date('2024-07-22 23:59:59.999Z'));
      expect(dates[0].types).toEqual([ReviewCycleEventType.START_SELF_REVIEWS]);

      expect(dates[1].date).toEqual(new Date('2024-07-24 23:59:59.999Z'));
      expect(dates[1].types).toEqual([
        ReviewCycleEventType.SELF_REVIEW_DUE_REMINDER,
      ]);

      expect(dates[2].date).toEqual(new Date('2024-07-26 23:59:59.999Z'));
      expect(dates[2].types).toEqual([
        ReviewCycleEventType.SELF_REVIEW_OVERDUE_REMINDER,
      ]);
    });
    test('first reminder before weekend', async () => {
      const dates = selfReviewEventDates({
        selfReflectionCycleEnabled: true,
        selfReviewStartDate: new Date('2024-07-18 23:59:59.999Z'),
        selfReviewEndDate: new Date('2024-07-23 23:59:59.999Z'),
      });
      expect(dates).toHaveLength(4);

      expect(dates[0].date).toEqual(new Date('2024-07-18 23:59:59.999Z'));
      expect(dates[0].types).toEqual([ReviewCycleEventType.START_SELF_REVIEWS]);

      expect(dates[1].date).toEqual(new Date('2024-07-19 23:59:59.999Z'));
      expect(dates[1].types).toEqual([
        ReviewCycleEventType.SELF_REVIEW_REMINDER,
      ]);

      expect(dates[2].date).toEqual(new Date('2024-07-23 23:59:59.999Z'));
      expect(dates[2].types).toEqual([
        ReviewCycleEventType.SELF_REVIEW_DUE_REMINDER,
      ]);

      expect(dates[3].date).toEqual(new Date('2024-07-25 23:59:59.999Z'));
      expect(dates[3].types).toEqual([
        ReviewCycleEventType.SELF_REVIEW_OVERDUE_REMINDER,
      ]);
    });
  });

  describe('managerReviewEventDates', () => {
    test('disabled', async () => {
      const dates = managerReviewEventDates({
        managerReflectionCycleEnabled: false,
      });
      expect(dates).toHaveLength(0);
    });
    test('overdue reminder after weekend', async () => {
      const dates = managerReviewEventDates({
        managerReflectionCycleEnabled: true,
        managerReviewStartDate: new Date('2024-07-22 23:59:59.999Z'),
        managerReviewEndDate: new Date('2024-07-25 23:59:59.999Z'),
      });
      expect(dates).toHaveLength(4);

      expect(dates[0].date).toEqual(new Date('2024-07-22 23:59:59.999Z'));
      expect(dates[0].types).toEqual([
        ReviewCycleEventType.START_MANAGER_REVIEWS,
      ]);

      expect(dates[1].date).toEqual(new Date('2024-07-23 23:59:59.999Z'));
      expect(dates[1].types).toEqual([
        ReviewCycleEventType.MANAGER_REVIEW_REMINDER,
      ]);

      expect(dates[2].date).toEqual(new Date('2024-07-25 23:59:59.999Z'));
      expect(dates[2].types).toEqual([
        ReviewCycleEventType.MANAGER_REVIEW_DUE_REMINDER,
      ]);

      expect(dates[3].date).toEqual(new Date('2024-07-29 23:59:59.999Z'));
      expect(dates[3].types).toEqual([
        ReviewCycleEventType.MANAGER_REVIEW_OVERDUE_REMINDER,
      ]);
    });
    test('first reminder skipped for short cycle', async () => {
      const dates = managerReviewEventDates({
        managerReflectionCycleEnabled: true,
        managerReviewStartDate: new Date('2024-07-22 23:59:59.999Z'),
        managerReviewEndDate: new Date('2024-07-24 23:59:59.999Z'),
      });

      expect(dates).toHaveLength(3);

      expect(dates[0].date).toEqual(new Date('2024-07-22 23:59:59.999Z'));
      expect(dates[0].types).toEqual([
        ReviewCycleEventType.START_MANAGER_REVIEWS,
      ]);

      expect(dates[1].date).toEqual(new Date('2024-07-24 23:59:59.999Z'));
      expect(dates[1].types).toEqual([
        ReviewCycleEventType.MANAGER_REVIEW_DUE_REMINDER,
      ]);

      expect(dates[2].date).toEqual(new Date('2024-07-26 23:59:59.999Z'));
      expect(dates[2].types).toEqual([
        ReviewCycleEventType.MANAGER_REVIEW_OVERDUE_REMINDER,
      ]);
    });
    test('first reminder before weekend', async () => {
      const dates = managerReviewEventDates({
        managerReflectionCycleEnabled: true,
        managerReviewStartDate: new Date('2024-07-18 23:59:59.999Z'),
        managerReviewEndDate: new Date('2024-07-23 23:59:59.999Z'),
      });
      expect(dates).toHaveLength(4);

      expect(dates[0].date).toEqual(new Date('2024-07-18 23:59:59.999Z'));
      expect(dates[0].types).toEqual([
        ReviewCycleEventType.START_MANAGER_REVIEWS,
      ]);

      expect(dates[1].date).toEqual(new Date('2024-07-19 23:59:59.999Z'));
      expect(dates[1].types).toEqual([
        ReviewCycleEventType.MANAGER_REVIEW_REMINDER,
      ]);

      expect(dates[2].date).toEqual(new Date('2024-07-23 23:59:59.999Z'));
      expect(dates[2].types).toEqual([
        ReviewCycleEventType.MANAGER_REVIEW_DUE_REMINDER,
      ]);

      expect(dates[3].date).toEqual(new Date('2024-07-25 23:59:59.999Z'));
      expect(dates[3].types).toEqual([
        ReviewCycleEventType.MANAGER_REVIEW_OVERDUE_REMINDER,
      ]);
    });
  });
});
