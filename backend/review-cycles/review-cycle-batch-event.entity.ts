import { generateToken } from '@backend/common/generateToken';
import { Organization } from '@backend/organizations/organization.entity';
import { ScheduledEvent } from '@backend/scheduled_events/scheduled_event.entity';
import { isToken } from '@shared/isToken';
import {
  IReviewCycle,
  IReviewCycleBatchEvent,
  ReviewCycleBatchEventToken,
  ReviewCycleEventType,
  ReviewCycleToken,
} from '@shared/review-cycles';
import {
  IAutoScheduledEvent,
  ScheduledEventToken,
} from '@shared/scheduled_event';
import { IOrganization, OrganizationToken } from '@shared/types';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryColumn,
} from 'typeorm';

import { ReviewCycle } from './review-cycle.entity';

@Entity()
export class ReviewCycleBatchEvent implements IReviewCycleBatchEvent {
  @PrimaryColumn()
  token: ReviewCycleBatchEventToken;

  @Column()
  organizationToken: OrganizationToken;

  @ManyToOne(() => Organization)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_review_cycle_batch_event_organizationToken',
  })
  organization: IOrganization;

  @Column()
  reviewCycleToken: ReviewCycleToken;

  @ManyToOne(() => ReviewCycle, { nullable: false })
  @JoinColumn({
    foreignKeyConstraintName: 'fk_review_cycle_batch_event_reviewCycleToken',
  })
  reviewCycle: IReviewCycle;

  @Column({ array: true, nullable: false, type: String })
  events: ReviewCycleEventType[];

  @Column()
  scheduledEventToken: ScheduledEventToken;

  @OneToOne(() => ScheduledEvent)
  @JoinColumn()
  scheduledEvent: IAutoScheduledEvent;

  static generateToken = generateToken<ReviewCycleBatchEventToken>('rcb_');
  static isToken = isToken<ReviewCycleBatchEventToken>('rcb_');
}
