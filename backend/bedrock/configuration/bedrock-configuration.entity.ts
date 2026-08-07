import { generateToken } from '@backend/common/generateToken';
import { Organization } from '@backend/organizations/organization.entity';
import {
  BedrockConfigurationToken,
  IBedrockConfiguration,
  isBedrockConfigurationToken,
} from '@shared/bedrock';
import { IOrganization, OrganizationToken } from '@shared/types';
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
@Index('unq_bedrock_configuration_orgToken', ['organizationToken'], {
  unique: true,
  where: '"deletedDate" IS NULL',
})
@Entity()
export class BedrockConfiguration implements IBedrockConfiguration {
  @PrimaryColumn()
  token: BedrockConfigurationToken;

  @Column()
  organizationToken: OrganizationToken;

  @ManyToOne(() => Organization)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_bedrock_configuration_organizationToken',
  })
  organization: IOrganization;

  @Column('character varying', { array: true, default: [] })
  channelIds: string[];

  @Column({ nullable: true })
  enabledAt?: Date;

  @Column()
  enrollmentLimit: number;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  static generateToken = generateToken<BedrockConfigurationToken>('bc_');

  static isToken = isBedrockConfigurationToken;
}
