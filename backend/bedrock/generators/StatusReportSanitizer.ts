import { Injectable } from '@nestjs/common';

export interface ICommonWorkItem {
  task_title?: string;
  supporting_work_tasks?: string[];
  ts?: string[];
}

@Injectable()
export class StatusReportSanitizer {
  private readonly TS_REGEX = /\s\(ts: \d+\.\d+\)/g;

  /**
   * @returns A copy of the workItems in the same order, removing any references to "(ts: <nnnnn>)"
   * that the AI sometimes adds.
   */
  sanitize<T extends ICommonWorkItem>(workItems: T[]): T[] {
    return workItems.map((item) => ({
      ...item,
      task_title: item.task_title
        ? this.removeTs(item.task_title)
        : item.task_title,
      supporting_work_tasks: item.supporting_work_tasks
        ? item.supporting_work_tasks.map((task) => this.removeTs(task))
        : item.supporting_work_tasks,
    }));
  }

  private removeTs(text: string): string {
    return text.replaceAll(this.TS_REGEX, '');
  }
}
