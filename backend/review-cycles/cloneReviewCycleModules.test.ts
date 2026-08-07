import { IReviewCycle } from '@shared/review-cycles';
import { addDays } from 'date-fns';

import { cloneReviewCycleModules } from './cloneReviewCycleModules';

const isoDate = (dateString: string) => new Date(`${dateString}T23:59:59.999Z`);
const NOW = new Date(isoDate('2024-10-09'));

describe('cloneReviewCycleModules', () => {
  test('Manager review only', () => {
    const existingCycle = mockReviewCycle({
      managerReflectionCycleEnabled: true,
      managerReviewStartDate: isoDate('2024-09-23'),
      managerReviewEndDate: isoDate('2024-09-25'),
      sharedByDate: isoDate('2024-09-28'),
      startedDate: isoDate('2024-09-23'),
    });
    const newCycle: IReviewCycle = {} as any;

    cloneReviewCycleModules(existingCycle, newCycle, NOW);

    expect(newCycle.managerReflectionCycleEnabled).toBe(true);
    expect(newCycle.managerReviewStartDate).toEqual(isoDate('2024-10-28'));
    expect(newCycle.managerReviewEndDate).toEqual(
      addDays(isoDate('2024-10-28'), 2),
    );
    // this occurs over DST change and thus why the expected value is computed
    expect(newCycle.sharedByDate).toEqual(addDays(isoDate('2024-10-28'), 5));
    expect(newCycle.peerReviewCycleEnabled).toBe(false);
    expect(newCycle.selfReflectionCycleEnabled).toBe(false);
  });

  test('Self review only', () => {
    const existingCycle = mockReviewCycle({
      selfReflectionCycleEnabled: true,
      selfReviewStartDate: isoDate('2024-09-23'),
      selfReviewEndDate: isoDate('2024-09-25'),
      startedDate: isoDate('2024-09-23'),
    });
    const newCycle = mockReviewCycle();

    cloneReviewCycleModules(existingCycle, newCycle, NOW);

    expect(newCycle.selfReflectionCycleEnabled).toBe(true);
    expect(newCycle.selfReviewStartDate).toEqual(isoDate('2024-10-28'));
    expect(newCycle.selfReviewEndDate).toEqual(isoDate('2024-10-30'));
    expect(newCycle.sharedByDate).toBeUndefined();
    expect(newCycle.peerReviewCycleEnabled).toBe(false);
    expect(newCycle.managerReflectionCycleEnabled).toBe(false);
  });

  test('Peer review only', () => {
    const existingCycle = mockReviewCycle({
      peerReviewCycleEnabled: true,
      peerSelectionStartDate: isoDate('2024-09-16'),
      peerSelectionEndDate: isoDate('2024-09-18'),
      peerApprovalStartDate: isoDate('2024-09-20'),
      peerApprovalEndDate: isoDate('2024-09-22'),
      peerFeedbackStartDate: isoDate('2024-09-23'),
      peerFeedbackEndDate: isoDate('2024-09-27'),
      sharedByDate: isoDate('2024-09-30'),
      startedDate: isoDate('2024-09-16'),
    });
    const newCycle: IReviewCycle = {} as any;

    cloneReviewCycleModules(existingCycle, newCycle, NOW);

    expect(newCycle.peerReviewCycleEnabled).toBe(true);
    expect(newCycle.peerSelectionStartDate).toEqual(isoDate('2024-10-28'));
    expect(newCycle.peerSelectionEndDate).toEqual(
      addDays(isoDate('2024-10-28'), 2),
    );
    expect(newCycle.peerApprovalStartDate).toEqual(
      addDays(isoDate('2024-10-28'), 4),
    );
    expect(newCycle.peerApprovalEndDate).toEqual(
      addDays(isoDate('2024-10-28'), 6),
    );
    expect(newCycle.peerFeedbackStartDate).toEqual(
      addDays(isoDate('2024-10-28'), 7),
    );
    expect(newCycle.peerFeedbackEndDate).toEqual(
      addDays(isoDate('2024-10-28'), 11),
    );
    expect(newCycle.sharedByDate).toEqual(addDays(isoDate('2024-10-28'), 14));
    expect(newCycle.managerReflectionCycleEnabled).toBe(false);
    expect(newCycle.selfReflectionCycleEnabled).toBe(false);
  });

  test('All modules', () => {
    const existingCycle = mockReviewCycle({
      peerReviewCycleEnabled: true,
      peerSelectionStartDate: isoDate('2024-09-16'),
      peerSelectionEndDate: isoDate('2024-09-18'),
      peerApprovalStartDate: isoDate('2024-09-20'),
      peerApprovalEndDate: isoDate('2024-09-22'),
      peerFeedbackStartDate: isoDate('2024-09-23'),
      peerFeedbackEndDate: isoDate('2024-09-27'),
      selfReflectionCycleEnabled: true,
      selfReviewStartDate: isoDate('2024-09-23'),
      selfReviewEndDate: isoDate('2024-09-25'),
      managerReflectionCycleEnabled: true,
      managerReviewStartDate: isoDate('2024-09-23'),
      managerReviewEndDate: isoDate('2024-09-25'),
      sharedByDate: isoDate('2024-09-30'),
      startedDate: isoDate('2024-09-16'),
    });
    const newCycle: IReviewCycle = {} as any;

    cloneReviewCycleModules(existingCycle, newCycle, NOW);

    expect(newCycle.peerReviewCycleEnabled).toBe(true);
    expect(newCycle.peerSelectionStartDate).toEqual(isoDate('2024-10-28'));
    expect(newCycle.peerSelectionEndDate).toEqual(
      addDays(isoDate('2024-10-28'), 2),
    );
    expect(newCycle.peerApprovalStartDate).toEqual(
      addDays(isoDate('2024-10-28'), 4),
    );
    expect(newCycle.peerApprovalEndDate).toEqual(
      addDays(isoDate('2024-10-28'), 6),
    );
    expect(newCycle.peerFeedbackStartDate).toEqual(
      addDays(isoDate('2024-10-28'), 7),
    );
    expect(newCycle.peerFeedbackEndDate).toEqual(
      addDays(isoDate('2024-10-28'), 11),
    );
    expect(newCycle.managerReflectionCycleEnabled).toBe(true);
    expect(newCycle.managerReviewStartDate).toEqual(
      addDays(isoDate('2024-10-28'), 7),
    );
    expect(newCycle.managerReviewEndDate).toEqual(
      addDays(isoDate('2024-10-28'), 9),
    );
    expect(newCycle.selfReflectionCycleEnabled).toBe(true);
    expect(newCycle.selfReviewStartDate).toEqual(
      addDays(isoDate('2024-10-28'), 7),
    );
    expect(newCycle.selfReviewEndDate).toEqual(
      addDays(isoDate('2024-10-28'), 9),
    );
    // this occurs over DST change and thus why the expected value is computed
    expect(newCycle.sharedByDate).toEqual(addDays(isoDate('2024-10-28'), 14));
  });

  test('Unstarted cycle', () => {
    const existingCycle = mockReviewCycle({
      peerReviewCycleEnabled: true,
      peerSelectionStartDate: isoDate('2024-09-16'),
      peerSelectionEndDate: isoDate('2024-09-18'),
      peerApprovalStartDate: isoDate('2024-09-20'),
      peerApprovalEndDate: isoDate('2024-09-22'),
      peerFeedbackStartDate: isoDate('2024-09-23'),
      peerFeedbackEndDate: isoDate('2024-09-27'),
      selfReflectionCycleEnabled: true,
      selfReviewStartDate: isoDate('2024-09-23'),
      selfReviewEndDate: isoDate('2024-09-25'),
      managerReflectionCycleEnabled: true,
      managerReviewStartDate: isoDate('2024-09-23'),
      managerReviewEndDate: isoDate('2024-09-25'),
      sharedByDate: isoDate('2024-09-30'),
    });
    const newCycle: IReviewCycle = {} as any;

    cloneReviewCycleModules(existingCycle, newCycle, NOW);

    expect(newCycle.peerReviewCycleEnabled).toBe(true);
    expect(newCycle.peerSelectionStartDate).toEqual(isoDate('2024-09-16'));
    expect(newCycle.peerSelectionEndDate).toEqual(isoDate('2024-09-18'));
    expect(newCycle.peerApprovalStartDate).toEqual(isoDate('2024-09-20'));
    expect(newCycle.peerApprovalEndDate).toEqual(isoDate('2024-09-22'));
    expect(newCycle.peerFeedbackStartDate).toEqual(isoDate('2024-09-23'));
    expect(newCycle.peerFeedbackEndDate).toEqual(isoDate('2024-09-27'));
    expect(newCycle.managerReflectionCycleEnabled).toBe(true);
    expect(newCycle.managerReviewStartDate).toEqual(isoDate('2024-09-23'));
    expect(newCycle.managerReviewEndDate).toEqual(isoDate('2024-09-25'));
    expect(newCycle.selfReflectionCycleEnabled).toBe(true);
    expect(newCycle.selfReviewStartDate).toEqual(isoDate('2024-09-23'));
    expect(newCycle.selfReviewEndDate).toEqual(isoDate('2024-09-25'));
    expect(newCycle.sharedByDate).toEqual(isoDate('2024-09-30'));
  });
});

const mockReviewCycle = (attrs: Partial<IReviewCycle> = {}): IReviewCycle => {
  return attrs as any;
};
