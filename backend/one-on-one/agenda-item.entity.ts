import { generateToken } from '@backend/common/generateToken';
import { Goal } from '@backend/goals/goal.entity';
import { Impact } from '@backend/impacts/impact.entity';
import { Organization } from '@backend/organizations/organization.entity';
import { User } from '@backend/users/user.entity';
import { IGoal } from '@shared/goals';
import { IImpact } from '@shared/impacts';
import { isToken } from '@shared/isToken';
import { AgendaItemToken, IAgendaItem, IOneOnOne } from '@shared/one-on-one';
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
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

import { OneOnOne } from './one-on-one.entity';

@Entity()
export class AgendaItem implements IAgendaItem {
  @PrimaryColumn()
  token: AgendaItemToken;

  @Column({ nullable: true })
  text?: string;

  @Column()
  organizationToken: OrganizationToken;

  @Column({ nullable: true })
  createdByToken?: UserToken;

  @ManyToOne(() => User)
  @JoinColumn()
  createdBy?: IUser;

  @Column({ nullable: true })
  completedByToken?: UserToken;

  @ManyToOne(() => User)
  @JoinColumn()
  completedBy?: IUser;

  @ManyToOne(() => Organization)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_agenda_item_organizationToken',
  })
  organization?: IOrganization;

  @Column({ nullable: true })
  completedDate?: Date;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  @ManyToMany(() => Impact)
  @JoinTable()
  journalEntries: IImpact[];

  @ManyToMany(() => Goal)
  @JoinTable()
  goals: IGoal[];

  @ManyToMany(() => OneOnOne)
  oneOnOnes: IOneOnOne[];

  static generateToken = generateToken<AgendaItemToken>('ai_');
  static isToken = isToken<AgendaItemToken>('ai_');
}
