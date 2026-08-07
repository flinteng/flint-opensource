import { generateToken } from '@backend/common/generateToken';
import { Organization } from '@backend/organizations/organization.entity';
import { User } from '@backend/users/user.entity';
import { isToken } from '@shared/isToken';
import { ActionItemToken, IActionItem, IOneOnOne } from '@shared/one-on-one';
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
  ManyToMany,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

import { OneOnOne } from './one-on-one.entity';

@Entity()
export class ActionItem implements IActionItem {
  @PrimaryColumn()
  token: ActionItemToken;

  @Column()
  text: string;

  @Column()
  organizationToken: OrganizationToken;

  @Column({ nullable: true })
  createdByToken?: UserToken;

  @ManyToOne(() => User)
  @JoinColumn()
  createdBy?: IUser;

  @CreateDateColumn()
  createdDate: Date;

  @Column({ nullable: true })
  assignedToToken?: UserToken;

  @ManyToOne(() => User)
  @JoinColumn()
  assignedTo?: IUser;

  @ManyToMany(() => OneOnOne, (oneOnOne) => oneOnOne.actionItems)
  oneOnOnes: IOneOnOne[];

  @Column({ nullable: true })
  completedByToken?: UserToken;

  @ManyToOne(() => User)
  @JoinColumn()
  completedBy?: IUser;

  @Column({ nullable: true })
  completedDate?: Date;

  @ManyToOne(() => Organization)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_action_item_organizationToken',
  })
  organization?: IOrganization;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  static generateToken = generateToken<ActionItemToken>('act_');
  static isToken = isToken<ActionItemToken>('act_');
}
