import { generateToken } from '@backend/common/generateToken';
import { Impact } from '@backend/impacts/impact.entity';
import { Organization } from '@backend/organizations/organization.entity';
import { ReviewCycle } from '@backend/review-cycles/review-cycle.entity';
import { Tag } from '@backend/tags/tag.entity';
import { Task } from '@backend/tasks/task.entity';
import { User } from '@backend/users/user.entity';
import { IImpact } from '@shared/impacts';
import { isToken } from '@shared/isToken';
import { QuestionSetToken } from '@shared/questionSets';
import {
  IReflection,
  IReflectionResponse,
  ProductName,
  ReflectionScheduleEventToken,
  ReflectionState,
  ReflectionToken,
} from '@shared/reflections';
import { IReviewCycle, ReviewCycleToken } from '@shared/review-cycles';
import { ITag } from '@shared/tags';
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
  Index,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

import { ReflectionScheduleEvent } from './configuration/reflection_schedule_event.entity';
import { ReflectionResponse } from './reflection_response.entity';

@Entity()
export class Reflection implements IReflection {
  @PrimaryColumn()
  token: ReflectionToken;

  @Column()
  organizationToken: OrganizationToken;

  @ManyToOne(() => Organization)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_reflection_organizationToken',
  })
  organization: IOrganization;

  @Column()
  title: string;

  @Column()
  receiverToken: UserToken;

  @ManyToOne(() => User)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_reflection_receiver',
  })
  receiver: IUser;

  @Column()
  authorToken: UserToken;

  @ManyToOne(() => User)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_reflection_author',
  })
  author: IUser;

  @Column()
  privateNote: string;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  @ManyToMany(() => Impact)
  @JoinTable({ name: 'reflection_accomplishments' })
  accomplishments: IImpact[];

  @Column()
  textContext: string;

  @ManyToMany(() => Tag)
  @JoinTable({ name: 'reflection_tags' })
  tags: ITag[];

  @ManyToOne(() => ReflectionScheduleEvent)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_reflection_reflectionScheduleEventToken',
  })
  reflectionScheduleEvent: ReflectionScheduleEvent;

  @Index()
  @Column({ nullable: true })
  reflectionScheduleEventToken?: ReflectionScheduleEventToken;

  @ManyToOne(() => ReviewCycle)
  @JoinColumn({ foreignKeyConstraintName: 'fk_reflection_reviewCycleToken' })
  reviewCycle?: IReviewCycle;

  @Column({ nullable: true })
  reviewCycleToken?: ReviewCycleToken;

  @Column()
  state: ReflectionState;

  @Column()
  startDate: Date;

  @Column()
  endDate: Date;

  @Column({ nullable: true })
  questionSetToken?: QuestionSetToken;

  @OneToMany(() => ReflectionResponse, (response) => response.reflection)
  responses: IReflectionResponse[];

  @Column({ nullable: true })
  completedDate?: Date;

  @Column({ nullable: true })
  sharedDate?: Date;

  @Column({ default: true })
  includeWork: boolean;

  @Column({ default: true })
  includePrivateNote: boolean;

  @OneToOne(() => Task, (task) => task.reflection)
  task?: Task;

  @Column({ default: ProductName.REFLECTION })
  productName: ProductName;

  /**
   * Whether or not the reflection can be edited.
   * This does not control whether the reflection can be shared.
   */
  @Column({ default: true })
  canEdit: boolean;

  static generateToken = generateToken<ReflectionToken>('r_');
  static isToken = isToken<ReflectionToken>('r_');
}
