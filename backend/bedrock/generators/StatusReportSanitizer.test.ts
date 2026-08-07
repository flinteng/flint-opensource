import { Test } from '@nestjs/testing';

import {
  ICommonWorkItem,
  StatusReportSanitizer,
} from './StatusReportSanitizer';

describe('StatusReportSanitizer', () => {
  test('basic removal and unchanged', async () => {
    const sanitizer = await inject();

    const raw: ICommonWorkItem[] = [
      {
        task_title: 'Here is a title (ts: 987654321.123456)',
        supporting_work_tasks: ['Here is a task (ts: 1111111.22222222)'],
      },
      {
        task_title: 'Here is another title',
        supporting_work_tasks: ['Lots: 22 is the best'],
      },
    ];
    const replaced = sanitizer.sanitize(raw);
    const item0 = replaced[0];
    expect(item0.task_title).toBe('Here is a title');
    expect(item0.supporting_work_tasks[0]).toBe('Here is a task');
    const item1 = replaced[1];
    expect(item1.task_title).toBe('Here is another title');
    expect(item1.supporting_work_tasks[0]).toBe('Lots: 22 is the best');
  });
});

const inject = async (): Promise<StatusReportSanitizer> => {
  return await Test.createTestingModule({
    providers: [StatusReportSanitizer],
  })
    .compile()
    .then((moduleRef) =>
      moduleRef.get<StatusReportSanitizer>(StatusReportSanitizer),
    );
};
