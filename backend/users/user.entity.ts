import { Organization } from '@backend/organizations/organization.entity';
import { Team } from '@backend/team/team.entity';
import { isToken } from '@shared/isToken';
import {
  IOrganization,
  ITeam,
  IUser,
  OrganizationToken,
  UserRole,
  UserSource,
  UserToken,
} from '@shared/types';
import { Exclude } from 'class-transformer';
import randomstring from 'randomstring';
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  ManyToMany,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

export const USER_TOKEN_PREFIX = 'u_';
export const USER_TOKEN_REGEX = /^u_([a-zA-Z0-9_-]){8}$/;

@Entity()
@Index('idx_user_organizationToken_slackId', ['organizationToken', 'slackId'])
export class User implements IUser {
  @PrimaryColumn()
  token: UserToken;

  @Column({ nullable: true })
  @Index() // TODO figure out if this is sufficient for case insensitive likes
  name: string;

  @Column({ default: UserSource.SLACK })
  source: UserSource;

  @Column()
  email: string;

  @Column({ nullable: true })
  googleEmail?: string;

  @Column({ nullable: true })
  @Exclude()
  password: string;

  @Column({ type: String })
  role: UserRole;

  @Column({ nullable: true })
  /** @deprecated Use managerTokens */
  managerToken?: UserToken;

  @Column('character varying', { array: true, nullable: true })
  managerTokens?: UserToken[];

  @Column({ nullable: true })
  organizationToken?: OrganizationToken;

  @ManyToOne(() => Organization)
  organization?: IOrganization;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  @Column({ nullable: true })
  firstLoginDate?: Date;

  @Column({ nullable: true })
  firstEntryCreatedDate?: Date;

  @Column({ nullable: true })
  slackId?: string;

  @Column({ nullable: true })
  slackImageUrl?: string;

  @Column({ default: true })
  sendReportImpactCreatedNotifications?: boolean;

  @Column({ default: true })
  sendReportImpactInactivityNotifications?: boolean;

  @Column({ default: true })
  sendImpactFeedbackNotifications?: boolean;

  @Column({ default: false })
  sendReportImpactFeedbackNotifications?: boolean;

  @Column({ default: true })
  sendManagerWeeklyImpactTrackerSummary?: boolean;

  @Column({ default: true })
  sendCreateImpactReminderNotifications?: boolean;

  @Column({ default: false })
  disableNotifications: boolean;

  @Column({ default: true })
  showSlackJournalEntryTour?: boolean;

  @Column({ default: true })
  showSlackSuggestedEntryTour?: boolean;

  @Column({ nullable: true })
  teamToken?: UserToken;

  @ManyToMany(() => Team, (team) => team.members)
  teams?: ITeam[];

  @OneToMany(() => Team, (team) => team.manager)
  managingTeams?: ITeam[];

  @OneToMany(() => Team, (team) => team.hrbp)
  partnerTeams?: ITeam[];

  @Column({ nullable: true })
  githubLogin?: string;

  @Column('jsonb', { nullable: true })
  @Exclude()
  slackUser?: string;

  static generateToken(): UserToken {
    return `${USER_TOKEN_PREFIX}${randomstring.generate(8)}`;
  }

  static isToken = isToken<UserToken>(USER_TOKEN_PREFIX);
}
