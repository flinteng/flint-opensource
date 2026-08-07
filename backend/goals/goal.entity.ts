import { generateToken } from '@backend/common/generateToken';
import { Feedback } from '@backend/feedback/feedback.entity';
import { Impact } from '@backend/impacts/impact.entity';
import { Reflection } from '@backend/reflections/reflection.entity';
import { User } from '@backend/users/user.entity';
import { GoalState, GoalToken, IGoal, IGoalList } from '@shared/goals';
import { IImpact } from '@shared/impacts';
import { isToken } from '@shared/isToken';
import { IReflection, ReflectionToken } from '@shared/reflections';
import {
  FeedbackToken,
  IFeedback,
  IUser,
  OrganizationToken,
  UserToken,
} from '@shared/types';
import { Exclude } from 'class-transformer';
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

import { GoalList } from './goal-list.entity';

@Entity()
export class Goal implements IGoal {
  @PrimaryColumn()
  token: GoalToken;

  @Column()
  title: string;

  @Column({ nullable: true })
  content?: string;

  @Column()
  userToken: UserToken;

  @ManyToOne(() => User)
  @JoinColumn()
  user?: IUser;

  @Column()
  authorToken: UserToken;

  @ManyToOne(() => User)
  @JoinColumn()
  author?: IUser;

  @Column()
  organizationToken?: OrganizationToken;

  @Column({ default: GoalState.ON_TRACK })
  state: GoalState;

  @Column({ nullable: true })
  dueDate?: Date;

  @Column({ nullable: true })
  feedbackToken?: FeedbackToken;

  @ManyToOne(() => Feedback)
  @JoinColumn()
  feedback?: IFeedback;

  @Column({ nullable: true })
  reflectionToken?: ReflectionToken;

  @ManyToOne(() => Reflection)
  @JoinColumn()
  reflection?: IReflection;

  @Column({ default: false })
  isPublic: boolean;

  @ManyToMany(() => User)
  @JoinTable()
  assignedUsers: IUser[];

  @ManyToMany(() => User)
  @JoinTable()
  followers: IUser[];

  @ManyToMany(() => Goal, (goal) => goal.supporting)
  @JoinTable()
  parents: IGoal[];

  @ManyToMany(() => Goal, (goal) => goal.parents)
  supporting: IGoal[];

  @ManyToMany(() => GoalList, (goalList) => goalList.goals)
  goalLists: IGoalList[];

  @Exclude()
  @ManyToMany(() => Impact, (i) => i.relatedGoals)
  /** @deprecated fetch entries from ImpactsService directly instead of joining so access control is properly applied. */
  relatedEntries?: IImpact[];

  @Column({ nullable: true })
  archivedDate?: Date;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  static generateToken = generateToken<GoalToken>('g_');
  static isToken = isToken<GoalToken>('g_');
}
