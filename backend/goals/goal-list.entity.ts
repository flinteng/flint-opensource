import { generateToken } from '@backend/common/generateToken';
import { User } from '@backend/users/user.entity';
import { GoalListToken, GoalToken, IGoal, IGoalList } from '@shared/goals';
import { IUser, OrganizationToken, UserToken } from '@shared/types';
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

import { Goal } from './goal.entity';

@Entity()
export class GoalList implements IGoalList {
  @PrimaryColumn()
  token: GoalListToken;

  @Column()
  title: string;

  @Column()
  userToken: UserToken;

  @ManyToOne(() => User)
  @JoinColumn()
  user: IUser;

  @ManyToMany(() => User)
  @JoinTable()
  followers: IUser[];

  @ManyToMany(() => Goal, (goal) => goal.goalLists)
  @JoinTable()
  goals: IGoal[];

  @Column('character varying', { array: true, default: [] })
  sortedGoals: GoalToken[];

  @Column()
  organizationToken: OrganizationToken;

  @Column({ nullable: true })
  archivedDate?: Date;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  static generateToken = generateToken<GoalListToken>('gl_');
}
