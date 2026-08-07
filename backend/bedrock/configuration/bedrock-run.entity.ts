import { generateToken } from '@backend/common/generateToken';
import { Organization } from '@backend/organizations/organization.entity';
import { User } from '@backend/users/user.entity';
import {
  BedrockJournalSpec,
  BedrockRunToken,
  IBedrockBatch,
  IBedrockRun,
} from '@shared/bedrock';
import { isToken } from '@shared/isToken';
import { IOrganization, IUser, OrganizationToken } from '@shared/types';
import { KnownBlock } from '@slack/types';
import { ChatCompletionCreateParamsBase } from 'openai/resources/chat/completions';
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

import { IBedrockReport } from '../IBedrockReport';
import { BedrockBatch } from './bedrock-batch.entity';

@Entity()
export class BedrockRun implements IBedrockRun {
  @PrimaryColumn()
  token: BedrockRunToken;

  @Column()
  organizationToken: OrganizationToken;

  @ManyToOne(() => Organization)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_bedrock_run_organizationToken',
  })
  organization: IOrganization;

  @ManyToOne(() => BedrockBatch)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_bedrock_run_batchToken',
  })
  batch?: IBedrockBatch;

  @ManyToOne(() => User)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_bedrock_run_user',
  })
  user: IUser;

  @Column('jsonb', { nullable: true })
  journal?: BedrockJournalSpec[];

  @Column({ nullable: true })
  journalSentAt?: Date;

  @Column('jsonb', { nullable: true })
  managerSummaryBlocks?: KnownBlock[];

  @Column({ nullable: true })
  managerSummarySentAt?: Date;

  @Column({ nullable: true })
  individualSummarySentAt?: Date;

  @Column('jsonb', { nullable: true })
  blocks?: KnownBlock[];

  @Column({ nullable: true })
  blocksSentAt?: Date;

  @Column({ nullable: true })
  raw?: string;

  @Column('jsonb', { nullable: true })
  report?: IBedrockReport;

  @Column('jsonb', { nullable: true })
  prompt?: ChatCompletionCreateParamsBase['messages'];

  @Column({ nullable: true })
  messagesSeen?: number;

  @Column({ nullable: true })
  userMessagesSeen?: number;

  @Column({ nullable: true })
  pullRequestsSeen?: number;

  @Column({ nullable: true })
  completeTicketsSeen?: number;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  static generateToken = generateToken<BedrockRunToken>('br_');
  static isToken = isToken<BedrockRunToken>('br_');
}
