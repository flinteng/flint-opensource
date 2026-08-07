import { generateToken } from '@backend/common/generateToken';
import { User } from '@backend/users/user.entity';
import { isToken } from '@shared/isToken';
import {
  DayOfWeek,
  IOneOnOneRelationship,
  OneOnOneRelationshipToken,
  ScheduleType,
} from '@shared/one-on-one';
import { IUser, OrganizationToken, UserToken } from '@shared/types';
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class OneOnOneRelationship implements IOneOnOneRelationship {
  @PrimaryColumn()
  token: OneOnOneRelationshipToken;

  @Column()
  organizationToken: OrganizationToken;

  @Column()
  ownerUserToken: UserToken;

  @ManyToOne(() => User)
  ownerUser: IUser;

  @Column()
  counterpartUserToken: UserToken;

  @ManyToOne(() => User)
  counterpartUser: IUser;

  @Column({ nullable: true })
  startDate?: Date;

  @Column({ default: ScheduleType.AD_HOC })
  schedule: ScheduleType;

  @Column({ nullable: true, array: true, type: Number })
  daysOfWeek?: DayOfWeek[];

  @Column({ nullable: true })
  scheduleUpdatedDate?: Date;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  @Column({ nullable: true })
  archivedDate?: Date;

  static generateToken = generateToken<OneOnOneRelationshipToken>('oor_');
  static isToken = isToken<OneOnOneRelationshipToken>('oor_');
}
