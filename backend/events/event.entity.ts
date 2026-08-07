import { EventSource, EventType, IEvent } from '@shared/events';
import { ReflectionToken } from '@shared/reflections';
import { ReviewCycleToken } from '@shared/review-cycles';
import { SurveyCycleToken, SurveyParticipantToken } from '@shared/surveys';
import {
  FeedbackRequestToken,
  FeedbackToken,
  OrganizationToken,
  TaskToken,
  UserToken,
} from '@shared/types';
import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class Event implements IEvent {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  userAgent?: string;

  @Column({ nullable: true })
  ipAddress?: string;

  @Column({ nullable: true })
  organizationToken?: OrganizationToken;

  @Column({ nullable: true })
  userToken?: UserToken;

  @Column({ nullable: true })
  giverToken?: UserToken;

  @Column({ nullable: true })
  receiverToken?: UserToken;

  @Column({ nullable: true })
  feedbackToken?: FeedbackToken;

  @Column({ nullable: true })
  feedbackRequestToken?: FeedbackRequestToken;

  @Column({ nullable: true })
  notificationToken?: string;

  @Column({ nullable: true })
  commentToken?: string;

  @Column({ nullable: true })
  impactToken?: string;

  @Column({ nullable: true })
  suggestedEntryToken?: string;

  @Column({ nullable: true })
  taskToken?: TaskToken;

  @Column({ nullable: true })
  reviewCycleToken?: ReviewCycleToken;

  @Column({ nullable: true })
  reflectionToken?: ReflectionToken;

  @Column({ nullable: true })
  surveyCycleToken?: SurveyCycleToken;

  @Column({ nullable: true })
  surveyParticipantToken?: SurveyParticipantToken;

  @Column({ nullable: true })
  eventType: EventType;

  @Column({ nullable: true, type: 'decimal', precision: 10, scale: 2 })
  decimalValue?: number;

  @Column({ nullable: true })
  decimalValueType?: string;

  @Column({ nullable: true })
  numberValue?: number;

  @Column({ nullable: true })
  numberValueType?: string;

  @Column({ nullable: true })
  numberValue2?: number;

  @Column({ nullable: true })
  numberValue2Type?: string;

  @Column({ nullable: true })
  numberValue3?: number;

  @Column({ nullable: true })
  numberValue3Type?: string;

  @Column({ nullable: true })
  stringValue?: string;

  @Column({ nullable: true })
  stringValueType?: string;

  @Column({ nullable: true })
  stringValue2?: string;

  @Column({ nullable: true })
  stringValue2Type?: string;

  @Column({ nullable: true })
  stringValue3?: string;

  @Column({ nullable: true })
  stringValue3Type?: string;

  @Column({ nullable: true })
  source?: EventSource;

  @CreateDateColumn()
  createdAt?: Date;

  @UpdateDateColumn()
  updatedAt?: Date;
}
