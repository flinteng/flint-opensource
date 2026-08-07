import { generateToken } from '@backend/common/generateToken';
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';

import { User } from './user.entity';

export const USER_TOKEN_PREFIX = 'u_';
export const USER_TOKEN_REGEX = /^u_([a-zA-Z0-9_-]){8}$/;

@Entity()
export class LoginToken {
  @PrimaryColumn()
  token: string;

  @Column()
  userToken: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE', onUpdate: 'CASCADE' })
  user: User;

  @Column({ nullable: true })
  code?: string;

  @CreateDateColumn()
  createdDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  static generateToken = generateToken<string>('lt_', 20);
}
