import { generateToken } from '@backend/common/generateToken';
import { FeedbackRequest } from '@backend/feedback/feedback_request.entity';
import { Impact } from '@backend/impacts/impact.entity';
import { SuggestedEntry } from '@backend/impacts/suggested_entry.entity';
import { Organization } from '@backend/organizations/organization.entity';
import { Reflection } from '@backend/reflections/reflection.entity';
import { ReviewCycle } from '@backend/review-cycles/review-cycle.entity';
import { SurveyCycle } from '@backend/surveys/survey-cycle.entity';
import { IImpact, ISuggestedEntry } from '@shared/impacts';
import { isToken } from '@shared/isToken';
import { IReflection, ReflectionToken } from '@shared/reflections';
import { IReviewCycle, ReviewCycleToken } from '@shared/review-cycles';
import { ISurveyCycle, SurveyCycleToken } from '@shared/surveys';
import {
  IFeedbackRequest,
  IOrganization,
  ITask,
  OrganizationToken,
  TaskToken,
  TaskType,
  UserToken,
} from '@shared/types';
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class Task implements ITask {
  @PrimaryColumn()
  token: TaskToken;

  @Column()
  organizationToken: OrganizationToken;

  @ManyToOne(() => Organization, { onUpdate: 'CASCADE', onDelete: 'CASCADE' })
  @JoinColumn({
    foreignKeyConstraintName: 'fk_task_organizationtoken',
  })
  organization: IOrganization;

  @Column()
  type: TaskType;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  @Column({ nullable: true })
  dueDate: Date;

  @Column({ nullable: true })
  firstReminderSentDate?: Date;

  @Column({ nullable: true })
  secondReminderSentDate?: Date;

  @Column({ nullable: true })
  completedDate?: Date;

  @Column({ nullable: true })
  declinedDate?: Date;

  @Column()
  assignedToken: UserToken;

  @Column({ nullable: true })
  title?: string;

  @OneToMany(() => FeedbackRequest, (feedbackRequest) => feedbackRequest.task)
  feedbackRequests: IFeedbackRequest[];

  @Column({ nullable: true })
  impactToken?: string;

  @ManyToOne(() => Impact)
  impact?: IImpact;

  @Column({ nullable: true })
  suggestedEntryToken?: string;

  @OneToOne(() => SuggestedEntry)
  @JoinColumn()
  suggestedEntry?: ISuggestedEntry;

  @ManyToOne(() => Reflection)
  @JoinColumn({ foreignKeyConstraintName: 'fk_task_reflection' })
  reflection?: IReflection;

  @Column({ nullable: true })
  reflectionToken?: ReflectionToken;

  @ManyToOne(() => ReviewCycle)
  @JoinColumn()
  reviewCycle?: IReviewCycle;

  @Column({ nullable: true })
  reviewCycleToken?: ReviewCycleToken;

  @ManyToOne(() => SurveyCycle)
  @JoinColumn()
  surveyCycle?: ISurveyCycle;

  @Column({ nullable: true })
  surveyCycleToken?: SurveyCycleToken;

  static generateToken = generateToken<TaskToken>('t_');
  static isToken = isToken<TaskToken>('t_');
}
