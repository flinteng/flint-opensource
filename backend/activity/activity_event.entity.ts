import { generateToken } from '@backend/common/generateToken';
import { GoalToken } from '@shared/goals';
import {
  ActionItemToken,
  AgendaItemToken,
  OneOnOneRelationshipToken,
} from '@shared/one-on-one';
import { SurveyParticipantToken } from '@shared/surveys';
import { OrganizationToken, UserToken } from '@shared/types';
import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum CheckinActivityEventType {
  CHECKIN_CREATED = 'CHECKIN_CREATED',
}
export enum GoalActivityEventType {
  GOAL_CREATED = 'GOAL_CREATED',
  GOAL_CONTENT_UPDATED = 'GOAL_CONTENT_UPDATED', // title or description
  GOAL_DUE_DATE_UPDATED = 'GOAL_DUE_DATE_UPDATED',
  GOAL_STATUS_UPDATED = 'GOAL_STATUS_UPDATED',
  GOAL_COMMENT = 'GOAL_COMMENT',
}
export enum OneOnOneActivityEventType {
  ADD_AGENDA_ITEM = 'ADD_AGENDA_ITEM',
  ADD_AGENDA_ITEM_NOTE = 'ADD_AGENDA_ITEM_NOTE',
  COMPLETE_AGENDA_ITEM = 'COMPLETE_AGENDA_ITEM',
  ADD_ACTION_ITEM = 'ADD_ACTION_ITEM',
  ADD_ACTION_ITEM_NOTE = 'ADD_ACTION_ITEM_NOTE',
  COMPLETE_ACTION_ITEM = 'COMPLETE_ACTION_ITEM',
  UPDATE_SHARED_NOTES = 'UPDATE_SHARED_NOTES',
}
export type ActivityEventType =
  | CheckinActivityEventType
  | GoalActivityEventType
  | OneOnOneActivityEventType;

export type ActivityEventToken = `ae_${string}`;

@Entity()
export class ActivityEvent {
  @PrimaryColumn()
  token: ActivityEventToken;

  @Column()
  type: ActivityEventType;

  @Column()
  userToken: UserToken;

  @Column()
  organizationToken: OrganizationToken;

  /**
   * Goal activity
   */
  @Column({ nullable: true })
  goalToken?: GoalToken;

  /**
   * 1-on-1 activity
   */
  @Column({ nullable: true })
  relationshipToken?: OneOnOneRelationshipToken;

  @Column({ nullable: true })
  agendaItemToken?: AgendaItemToken;

  @Column({ nullable: true })
  actionItemToken?: ActionItemToken;

  @Column({ nullable: true })
  participantToken?: SurveyParticipantToken;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  static generateToken = generateToken<ActivityEventToken>('ae_');
}

export type RecordActivityEvent = Omit<
  ActivityEvent,
  'createdDate' | 'updatedDate' | 'token'
>;
