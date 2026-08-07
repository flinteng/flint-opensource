import { generateToken } from '@backend/common/generateToken';
import { Organization } from '@backend/organizations/organization.entity';
import { User } from '@backend/users/user.entity';
import { JiraAccessToken } from '@shared/jira';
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

@Entity()
@Index('unq_jira_access_organizationToken', ['organizationToken'], {
  unique: true,
})
export class JiraAccess {
  @PrimaryColumn()
  token: JiraAccessToken;

  @Column()
  organizationToken: OrganizationToken;

  @ManyToOne(() => Organization)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_jira_access_organizationToken',
  })
  organization: IOrganization;

  @Column()
  rawAccessToken: string;

  @Column()
  rawRefreshToken: string;

  @Column()
  accessTokenExpiresAt: Date;

  @Column()
  refreshTokenExpiresAt: Date;

  @Column()
  linkedByUserToken: UserToken;

  @ManyToOne(() => User)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_jira_access_linkedByUserToken',
    name: 'linkedByUserToken',
  })
  linkedBy: IUser;

  @Column()
  linkedAt: Date;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  static generateToken = generateToken<JiraAccessToken>('ja_');
}
