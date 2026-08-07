import { generateToken } from '@backend/common/generateToken';
import { GenerateBedrockReportJobData } from '@backend/job_queues/GenerateBedrockReportScheduler';
import { Organization } from '@backend/organizations/organization.entity';
import {
  BedrockBatchToken,
  BedrockReportType,
  IBedrockBatch,
} from '@shared/bedrock';
import { IOrganization, OrganizationToken } from '@shared/types';
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

import { BedrockRun } from './bedrock-run.entity';

@Entity()
export class BedrockBatch implements IBedrockBatch {
  @PrimaryColumn()
  token: BedrockBatchToken;

  @Column()
  organizationToken: OrganizationToken;

  @ManyToOne(() => Organization)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_bedrock_batch_organizationToken',
  })
  organization: IOrganization;

  @OneToMany(() => BedrockRun, (run) => run.batch)
  runs?: BedrockRun[];

  @Column({ nullable: true })
  startDate?: Date;

  @Column({ nullable: true })
  endDate?: Date;

  @Column('jsonb')
  jobData: Pick<
    GenerateBedrockReportJobData,
    'type' | 'organizationToken' | 'oldest' | 'latest'
  >;

  @Column()
  type: BedrockReportType;

  @Column({ nullable: true })
  lastRun?: Date;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  static generateToken = generateToken<BedrockBatchToken>('bbt_');
}
