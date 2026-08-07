import { generateToken } from '@backend/common/generateToken';
import { Organization } from '@backend/organizations/organization.entity';
import { Question } from '@backend/questions/question.entity';
import { ScheduledEvent } from '@backend/scheduled_events/scheduled_event.entity';
import { User } from '@backend/users/user.entity';
import { isToken } from '@shared/isToken';
import { IQuestion, QuestionToken } from '@shared/questions';
import { IScheduledEvent } from '@shared/scheduled_event';
import {
  ISurveyCycle,
  ISurveyParticipant,
  SurveyCycleToken,
  SurveyRecurrence,
  SurveySectionType,
  SurveyType,
} from '@shared/surveys';
import {
  IOrganization,
  IUser,
  OrganizationToken,
  UserToken,
} from '@shared/types';
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

import { SurveyParticipant } from './survey-participant.entity';

@Entity()
export class SurveyCycle implements ISurveyCycle {
  @PrimaryColumn()
  token: SurveyCycleToken;

  @Column()
  organizationToken: OrganizationToken;

  @ManyToOne(() => Organization)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_survey_cycle_organizationToken',
  })
  organization: IOrganization;

  @Column({ nullable: true })
  correlationToken?: SurveyCycleToken;

  @Column()
  name: string;

  @Column({ default: SurveyType.BASIC })
  type: SurveyType;

  @Column({ nullable: true })
  ownerToken?: UserToken;

  @ManyToOne(() => User)
  @JoinColumn()
  owner?: IUser;

  @ManyToMany(() => Question)
  @JoinTable()
  questions: IQuestion[];

  @Column('character varying', { array: true, default: [] })
  sortedSections: Array<QuestionToken | SurveySectionType>;

  @OneToMany(() => SurveyParticipant, (participant) => participant.cycle)
  participants: ISurveyParticipant[];

  @OneToOne(() => ScheduledEvent)
  @JoinColumn()
  startEvent: IScheduledEvent;

  @OneToOne(() => ScheduledEvent)
  @JoinColumn()
  reminderEvent?: IScheduledEvent;

  @OneToOne(() => ScheduledEvent)
  @JoinColumn()
  finalReminderEvent?: IScheduledEvent;

  @OneToOne(() => ScheduledEvent)
  @JoinColumn()
  endEvent: IScheduledEvent;

  @Column({ default: false })
  anonymous: boolean;

  @Column({ nullable: true })
  startedDate?: Date;

  @Column({ nullable: true })
  endedDate?: Date;

  @Column({ nullable: true })
  recurrence?: SurveyRecurrence;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  static generateToken = generateToken<SurveyCycleToken>('sc_');
  static isToken = isToken<SurveyCycleToken>('sc_');
}
