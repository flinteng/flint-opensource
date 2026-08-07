import { Queue } from 'bull';

export abstract class AbstractScheduler<JobData> {
  constructor(protected readonly queue: Queue<JobData>) {}

  addJob(data: JobData) {
    return this.queue.add(data);
  }

  addJobs(jobs: JobData[]) {
    return this.queue.addBulk(jobs.map((job) => ({ data: job })));
  }

  getJob(jobId: string) {
    return this.queue.getJob(jobId);
  }
}
