import { User } from '@backend/users/user.entity';
import {
  GroupToken,
  IGroup,
  generateGroupToken,
  isGroupToken,
} from '@shared/groups';
import { IUser, OrganizationToken } from '@shared/types';
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinTable,
  ManyToMany,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class Group implements IGroup {
  @PrimaryColumn()
  token: GroupToken;

  @ManyToMany(() => User)
  @JoinTable()
  includedUsers: IUser[];

  @Column()
  organizationToken: OrganizationToken;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  static generateToken = generateGroupToken;
  static isToken = isGroupToken;
}
