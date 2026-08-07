import { generateToken } from '@backend/common/generateToken';
import {
  ChatCompletionToken,
  ChatCompletionType,
  IChatCompletion,
} from '@shared/completions';
import { isToken } from '@shared/isToken';
import { OrganizationToken, UserToken } from '@shared/types';
import { Exclude } from 'class-transformer';
import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class ChatCompletion implements IChatCompletion {
  @PrimaryColumn()
  token: ChatCompletionToken;

  @Column('jsonb', { nullable: true })
  @Exclude()
  source?: string;

  @Column('jsonb', { nullable: true })
  @Exclude()
  prompt?: string;

  @Column()
  organizationToken: OrganizationToken;

  @Column({ default: 'u_legacy' })
  userToken: UserToken;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @Column({ nullable: true })
  response?: string;

  @Column({ nullable: true })
  responseDate?: Date;

  @Column({ nullable: true })
  error?: string;

  @Column({ default: ChatCompletionType.SLACK_MESSAGE_SUGGESTED_ENTRY })
  type: ChatCompletionType;

  static generateToken = generateToken<ChatCompletionToken>('cc_');
  static isToken = isToken<ChatCompletionToken>('cc_');
}
