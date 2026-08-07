import { generateToken } from '@backend/common/generateToken';
import { Organization } from '@backend/organizations/organization.entity';
import { ScheduledEvent } from '@backend/scheduled_events/scheduled_event.entity';
import { User } from '@backend/users/user.entity';
import { isToken } from '@shared/isToken';
import {
  ActionItemToken,
  AgendaItemToken,
  IActionItem,
  IAgendaItem,
  IOneOnOne,
  IOneOnOneRelationship,
  OneOnOneRelationshipToken,
  OneOnOneToken,
} from '@shared/one-on-one';
import {
  IAutoScheduledEvent,
  ScheduledEventToken,
} from '@shared/scheduled_event';
import {
  IOrganization,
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
  OneToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

import { ActionItem } from './action-item.entity';
import { AgendaItem } from './agenda-item.entity';
import { OneOnOneRelationship } from './one-on-one-relationship.entity';

@Entity()
export class OneOnOne implements IOneOnOne {
  @PrimaryColumn()
  token: OneOnOneToken;

  @Column()
  organizationToken: OrganizationToken;

  @ManyToOne(() => Organization)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_one_on_one_organizationToken',
  })
  organization?: IOrganization;

  @Column()
  ownerUserToken: UserToken;

  @ManyToOne(() => User)
  ownerUser: IUser;

  @Column()
  counterpartUserToken: UserToken;

  @ManyToOne(() => User)
  counterpartUser: IUser;

  @Column({ nullable: true })
  ownerSharedNote?: string;

  @Exclude()
  @Column({ nullable: true })
  ownerPrivateNote?: string;

  @Exclude()
  @Column({ nullable: true })
  counterpartPrivateNote?: string;

  @Column({ nullable: true })
  counterpartSharedNote?: string;

  @ManyToMany(() => AgendaItem)
  @JoinTable()
  agenda: IAgendaItem[];

  @Column('character varying', { array: true, default: [] })
  sortedAgenda: AgendaItemToken[];

  @ManyToMany(() => ActionItem, (actionItem) => actionItem.oneOnOnes)
  @JoinTable()
  actionItems: IActionItem[];

  @Column('character varying', { array: true, default: [] })
  sortedActionItems: ActionItemToken[];

  @Column({ nullable: true })
  relationshipToken?: OneOnOneRelationshipToken;

  @ManyToOne(() => OneOnOneRelationship)
  relationship?: IOneOnOneRelationship;

  @Column({ nullable: true })
  endedDate?: Date;

  @Column({ nullable: true })
  reminderEventToken: ScheduledEventToken;

  @OneToOne(() => ScheduledEvent)
  @JoinColumn()
  reminderEvent?: IAutoScheduledEvent;

  @Column({ nullable: true })
  endEventToken: ScheduledEventToken;

  @OneToOne(() => ScheduledEvent)
  @JoinColumn()
  endEvent?: IAutoScheduledEvent;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  static generateToken = generateToken<OneOnOneToken>('oo_');
  static isToken = isToken<OneOnOneToken>('oo_');
}
