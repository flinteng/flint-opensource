import { SandboxTasksService } from '@backend/tasks/sandbox_tasks.service';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ImpactToken } from '@shared/impacts';
import { Repository } from 'typeorm';

import { Impact } from './impact.entity';

@Injectable()
export class SandboxImpactsService {
  constructor(
    @InjectRepository(Impact)
    private readonly impacts: Repository<Impact>,
    private readonly sandboxTasksService: SandboxTasksService,
  ) {}

  async adjustCreationDate(token: ImpactToken, date: Date) {
    const accomplishment = await this.impacts.findOneOrFail({
      where: { token },
      relations: ['tasks'],
    });
    accomplishment.createdDate = date;
    accomplishment.updatedDate = date;
    await this.impacts.save(accomplishment);
    const taskTokens = accomplishment.tasks.map((t) => t.token);
    await this.sandboxTasksService.adjustCreationDate(taskTokens, date);
  }
}
