import { ReviewCycleEventType } from '@shared/review-cycles';

import { groupByDate } from './groupByDate';

describe('groupByDate', () => {
  test('sorts by date', async () => {
    const date1 = new Date('2024-07-21 23:59:59.999Z');
    const date2 = new Date('2024-07-22 23:59:59.999Z');
    const date3 = new Date('2024-07-23 23:59:59.999Z');
    const grouped = groupByDate([
      {
        date: date2,
        types: [ReviewCycleEventType.CYCLE_INTRO],
      },
      {
        date: date3,
        types: [ReviewCycleEventType.SEND_PEER_FEEDBACK_REQUESTS],
      },
      {
        date: date1,
        types: [ReviewCycleEventType.FEEDBACK_REQUEST_REMINDER],
      },
    ]);
    expect(grouped).toHaveLength(3);
    expect(grouped[0].date).toEqual(date1);
    expect(grouped[0].types).toEqual([
      ReviewCycleEventType.FEEDBACK_REQUEST_REMINDER,
    ]);
    expect(grouped[1].date).toEqual(date2);
    expect(grouped[1].types).toEqual([ReviewCycleEventType.CYCLE_INTRO]);
    expect(grouped[2].date).toEqual(date3);
    expect(grouped[2].types).toEqual([
      ReviewCycleEventType.SEND_PEER_FEEDBACK_REQUESTS,
    ]);
  });

  test('groups by date and respects order', async () => {
    const grouped = groupByDate([
      {
        date: new Date('2024-07-22 23:59:59.999Z'),
        types: [ReviewCycleEventType.CYCLE_INTRO],
      },
      {
        date: new Date('2024-07-22 23:59:59.999Z'),
        types: [ReviewCycleEventType.SEND_PEER_FEEDBACK_REQUESTS],
      },
      {
        date: new Date('2024-07-22 23:59:59.999Z'),
        types: [ReviewCycleEventType.FEEDBACK_REQUEST_REMINDER],
      },
    ]);
    expect(grouped).toHaveLength(1);
    expect(grouped[0].date).toEqual(new Date('2024-07-22 23:59:59.999Z'));
    expect(grouped[0].types).toEqual([
      ReviewCycleEventType.CYCLE_INTRO,
      ReviewCycleEventType.SEND_PEER_FEEDBACK_REQUESTS,
      ReviewCycleEventType.FEEDBACK_REQUEST_REMINDER,
    ]);
  });
});
