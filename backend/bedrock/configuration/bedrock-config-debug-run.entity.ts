import { generateToken } from '@backend/common/generateToken';
import { Organization } from '@backend/organizations/organization.entity';
import {
  BedrockConfigDebugReport,
  BedrockConfigDebugRunToken,
  IBedrockConfigDebugRun,
} from '@shared/bedrock';
import { isToken } from '@shared/isToken';
import { IOrganization, OrganizationToken } from '@shared/types';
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

@Entity()
export class BedrockConfigDebugRun implements IBedrockConfigDebugRun {
  @PrimaryColumn()
  token: BedrockConfigDebugRunToken;

  @Column()
  organizationToken: OrganizationToken;

  @ManyToOne(() => Organization)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_bedrock_config_debug_run_organizationToken',
  })
  organization: IOrganization;

  @Column()
  startDate: Date;

  @Column()
  endDate: Date;

  @Column('jsonb')
  report: BedrockConfigDebugReport;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  static generateToken = generateToken<BedrockConfigDebugRunToken>('bcd_');
  static isToken = isToken<BedrockConfigDebugRunToken>('bcd_');
}
