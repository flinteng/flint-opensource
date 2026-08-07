import { generateToken } from '@backend/common/generateToken';
import { Organization } from '@backend/organizations/organization.entity';
import {
  BedrockChannelInfoToken,
  IBedrockChannel,
  IBedrockChannelInfo,
} from '@shared/bedrock';
import { isToken } from '@shared/isToken';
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
@Index('unq_bedrock_channel_info_organizationToken', ['organizationToken'], {
  unique: true,
  where: '"deletedDate" IS NULL',
})
export class BedrockChannelInfo implements IBedrockChannelInfo {
  @PrimaryColumn()
  token: BedrockChannelInfoToken;

  @Column()
  organizationToken: OrganizationToken;

  @ManyToOne(() => Organization)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_bedrock_channel_info_organizationToken',
  })
  organization: IOrganization;

  @Column({ nullable: true })
  lastUpdateScheduled?: Date;

  @Column({ nullable: true })
  lastUpdated?: Date;

  @Column('jsonb', { nullable: true })
  channels?: IBedrockChannel[];

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  static generateToken = generateToken<BedrockChannelInfoToken>('bci_');
  static isToken = isToken<BedrockChannelInfoToken>('bci_');
}
