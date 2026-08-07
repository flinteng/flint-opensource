import { Injectable } from '@nestjs/common';

import { IStatusReport } from './BasicWorkReportGenerator';

/**
 * 
 * A replacement for `WorkReportGenerator` that can be used to return
 * a hardcoded `IStatusReport` instead of calling OpenAI.
 * 
 * To use this class replace `WorkReportGenerator` in `BedrockModule` with:
    {
      provide: WorkReportGenerator,
      useClass: StaticWorkReportGenerator,
    },
 */
@Injectable()
export class StaticWorkReportGenerator {
  async generate(): Promise<IStatusReport> {
    return {
      work_items: [
        {
          task_title: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit',
          supporting_work_tasks: ['Proin non iaculis urna, eu pretium urna.'],
        },
        {
          task_title: 'Nullam ac mauris et tortor aliquam facilisis',
          supporting_work_tasks: [
            'Quisque id magna consequat, condimentum purus vel, cursus dui',
            'Nam finibus consectetur dolor at porttitor',
          ],
        },
      ],
    };
  }
}
