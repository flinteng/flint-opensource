import { AuditableColumn } from '@backend/audit/audit.decorator';
import { generateToken } from '@backend/common/generateToken';
import { Goal } from '@backend/goals/goal.entity';
import { Organization } from '@backend/organizations/organization.entity';
import { Task } from '@backend/tasks/task.entity';
import { User } from '@backend/users/user.entity';
import { BedrockRunToken } from '@shared/bedrock';
import { IGoal } from '@shared/goals';
import { IImpact, ImpactToken } from '@shared/impacts';
import { isToken } from '@shared/isToken';
import {
  ContentType,
  IOrganization,
  ITask,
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
  OneToMany,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class Impact implements IImpact {
  @AuditableColumn({ entityToken: true })
  @PrimaryColumn()
  token: ImpactToken;

  @Column({ nullable: true })
  organizationToken: OrganizationToken;

  @ManyToOne(() => Organization, { onDelete: 'CASCADE', onUpdate: 'CASCADE' })
  @JoinColumn({
    foreignKeyConstraintName: 'fk_impact_organizationtoken',
  })
  organization?: IOrganization;

  @AuditableColumn()
  @Column()
  title: string;

  @AuditableColumn()
  @Column({
    nullable: true,
  })
  description: string;

  @Column({
    nullable: true,
  })
  descriptionMarkdown?: string;

  @Column({ default: 'text/html' })
  contentType: ContentType;

  @Column()
  date: Date;

  @Column()
  userToken: UserToken;

  @ManyToOne(() => User)
  user: IUser;

  @ManyToMany(() => User)
  @JoinTable()
  collaborators: IUser[];

  @OneToMany(() => Task, (task) => task.impact)
  tasks: ITask[];

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  @Column({ nullable: true })
  suggestedEntryToken?: string;

  @Column({ nullable: true })
  chatCompletionToken?: string;

  @Column({ default: false })
  isPublic: boolean;

  @Column({ default: false })
  /** @deprecated */
  isPrivate: boolean;

  @ManyToMany(() => Goal, (g) => g.relatedEntries)
  @JoinTable()
  @Exclude()
  /** @deprecated fetch goals from GoalsService directly instead of joining so access control is properly applied */
  relatedGoals?: IGoal[];

  @Column({ nullable: true })
  bedrockRunToken?: BedrockRunToken;

  static generateToken = generateToken<ImpactToken>('i_');
  static isToken = isToken<ImpactToken>('i_');
}
