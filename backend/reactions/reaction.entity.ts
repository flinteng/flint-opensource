import { IReaction } from '@shared/reactions';
import { UserToken } from '@shared/types';
import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity()
export class Reaction implements IReaction {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userToken: UserToken;

  @Column()
  entityToken: string;

  @Column()
  emoji: string;

  @CreateDateColumn()
  createdDate: Date;
}
