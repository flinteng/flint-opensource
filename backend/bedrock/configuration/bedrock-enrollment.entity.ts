import { generateToken } from '@backend/common/generateToken';
import { Organization } from '@backend/organizations/organization.entity';
import { User } from '@backend/users/user.entity';
import {
  BedrockEnrollmentToken,
  IBedrockConfiguration,
  IBedrockEnrollment,
} from '@shared/bedrock';
import {
  IOrganization,
  IUser,
  OrganizationToken,
  UserToken,
} from '@shared/types';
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

import { BedrockConfiguration } from './bedrock-configuration.entity';

@Entity()
@Index(
  'unq_bedrock_enrollment_orgToken_userToken',
  ['organizationToken', 'userToken'],
  {
    unique: true,
    where: '"deletedDate" IS NULL',
  },
)
export class BedrockEnrollment implements IBedrockEnrollment {
  @PrimaryColumn()
  token: BedrockEnrollmentToken;

  @ManyToOne(() => Organization)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_bedrock_enrollment_organizationToken',
  })
  organization: IOrganization;

  @Column()
  organizationToken: OrganizationToken;

  @Column()
  userToken: UserToken;

  @ManyToOne(() => User)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_bedrock_enrollment_userToken',
  })
  user: IUser;

  @Column({ nullable: true })
  linearName?: string;

  @Column({ nullable: true })
  jiraName?: string;

  @ManyToOne(() => BedrockConfiguration)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_bedrock_enrollment_configurationToken',
  })
  configuration?: IBedrockConfiguration;

  @Column()
  enrolledAt: Date;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  static generateToken = generateToken<BedrockEnrollmentToken>('be_');
}
