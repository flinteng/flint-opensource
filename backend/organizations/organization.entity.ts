import { isToken } from '@shared/isToken';
import { SupportedTimezone } from '@shared/timezones';
import { IOrganization, OrganizationToken } from '@shared/types';
import { Exclude } from 'class-transformer';
import randomstring from 'randomstring';
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

export const ORGANIZATION_TOKEN_PREFIX = 'o_';
export const ORGANIZATION_TOKEN_REGEX = /^o_([a-zA-Z0-9_-]){8}$/;

@Entity()
export class Organization implements IOrganization {
  @PrimaryColumn()
  token: OrganizationToken;

  @Column()
  name: string;

  @Column({ nullable: true })
  debugChannel?: string;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  @Column({ nullable: true })
  activationDate: Date;

  @Column({ array: true, nullable: true, type: String })
  emailWhitelist?: string[];

  @Column({ nullable: true })
  @Exclude()
  userSynchronizationJob?: string;

  @Column({ default: false })
  sandboxMode: boolean;

  @Column({ default: true })
  opsCanImpersonate: boolean;

  @Column({ nullable: true })
  @Exclude()
  githubInstallationId?: number;

  @Column({ default: false })
  githubFeatureActive: boolean;

  @Column({ default: true })
  journalNotificationsActive: boolean;

  @Column({ default: SupportedTimezone['America/New_York'] })
  defaultTimezone: SupportedTimezone;

  @Column({ default: true })
  journalAlignmentEnabled: boolean;

  @Column({ nullable: true })
  journalAlignmentThreshold?: number;

  @Column({ default: true })
  oneOnOnesAlignmentEnabled: boolean;

  static get tokenPrefix() {
    return `o_`;
  }

  static generateToken(): OrganizationToken {
    return `${ORGANIZATION_TOKEN_PREFIX}${randomstring.generate(8)}`;
  }

  static isToken = isToken<OrganizationToken>(ORGANIZATION_TOKEN_PREFIX);
}
