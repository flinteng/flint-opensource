import { TransactionalEntityManager } from '@backend/common/typeorm';
import { Injectable, Logger } from '@nestjs/common';
import { EventType, IEvent } from '@shared/events';
import { Between, DataSource } from 'typeorm';

import { Event } from './event.entity';

@Injectable()
export class EventsService {
  private readonly logger = new Logger(EventsService.name);

  constructor(private readonly dataSource: DataSource) {}

  private get repository() {
    return this.dataSource.getRepository(Event);
  }

  async record(
    event: Partial<Event>,
    transactionalEntityManager?: TransactionalEntityManager,
  ) {
    const repository =
      transactionalEntityManager?.getRepository(Event) ?? this.repository;

    try {
      await repository.insert(event);
    } catch (error) {
      this.logger.error('Error recording event');
      this.logger.error(error);
    }
  }

  async reflectionCompleteEvents(
    startDate: Date,
    endDate: Date,
  ): Promise<IEvent[]> {
    return await this.repository.find({
      where: {
        eventType: EventType.REFLECTION_COMPLETE,
        createdAt: Between(startDate, endDate),
      },
    });
  }
}
