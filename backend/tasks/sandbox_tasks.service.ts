import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { TaskToken } from '@shared/types';
import { In, Repository } from 'typeorm';

import { Task } from './task.entity';

@Injectable()
export class SandboxTasksService {
  constructor(
    @InjectRepository(Task)
    private readonly repository: Repository<Task>,
  ) {}

  async adjustCreationDate(tokens: TaskToken[], date: Date) {
    const tasks = await this.repository.find({
      where: {
        token: In(tokens),
      },
    });
    for (const task of tasks) {
      task.createdDate = date;
      task.updatedDate = date;
    }
    await this.repository.save(tasks);
  }
}
