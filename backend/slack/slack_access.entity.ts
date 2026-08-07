import { generateToken } from '@backend/common/generateToken';
import { ISlackAccess, OrganizationToken, UserToken } from '@shared/types';
import { Exclude } from 'class-transformer';
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

type SlackAccessToken = `sa_${string}`;

@Entity()
export class SlackAccess implements ISlackAccess {
  @PrimaryColumn()
  token: SlackAccessToken;

  /**
   * Corresponds to slack team id or enterprise id
   */
  @Column()
  slackId: string;

  @Column({ nullable: true })
  botUserId?: string;

  @Column({ nullable: true })
  scope?: string;

  @Column({ nullable: true })
  teamName?: string;

  @Column('jsonb', { nullable: true })
  @Exclude()
  accessResponse?: string;

  @Column()
  @Exclude()
  accessToken: string;

  @Column()
  organizationToken?: OrganizationToken;

  @Column({ nullable: true })
  userToken?: UserToken;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  static generateToken = generateToken<SlackAccessToken>('sa_');
}
