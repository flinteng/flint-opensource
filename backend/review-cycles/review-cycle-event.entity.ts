import { generateToken } from '@backend/common/generateToken';
import { Organization } from '@backend/organizations/organization.entity';
import { ScheduledEvent } from '@backend/scheduled_events/scheduled_event.entity';
import {
  IReviewCycle,
  IReviewCycleEvent,
  ReviewCycleEventToken,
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
  Unique,
} from 'typeorm';

import { ReviewCycle } from './review-cycle.entity';

@Entity()
@Unique('unq_review_cycle_event_reviewCycleToken_type', [
  'reviewCycleToken',
  'type',
])
export class ReviewCycleEvent implements IReviewCycleEvent {
  @PrimaryColumn()
  token: ReviewCycleEventToken;

  @Column()
  organizationToken: OrganizationToken;

  @ManyToOne(() => Organization)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_review_cycle_event_organizationToken',
  })
  organization: IOrganization;

  @Column()
  reviewCycleToken: ReviewCycleToken;

  @ManyToOne(() => ReviewCycle, { nullable: false })
  @JoinColumn({
    foreignKeyConstraintName: 'fk_review_cycle_event_reviewCycleToken',
  })
  reviewCycle: IReviewCycle;

  @Column()
  type: ReviewCycleEventType;

  @Column()
  eventToken: ScheduledEventToken;

  @OneToOne(() => ScheduledEvent)
  @JoinColumn()
  event: IAutoScheduledEvent;

  static generateToken = generateToken<ReviewCycleEventToken>('rce_');
}
