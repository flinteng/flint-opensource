import { generateToken } from '@backend/common/generateToken';
import { Organization } from '@backend/organizations/organization.entity';
import { GithubPullToken, IGithubPull } from '@shared/github';
import { IOrganization, OrganizationToken } from '@shared/types';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class GithubPull implements IGithubPull {
  @PrimaryColumn()
  token: GithubPullToken;

  @Column({ nullable: true })
  organizationToken: OrganizationToken;

  @ManyToOne(() => Organization)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_github_pull_organizationToken',
  })
  organization: IOrganization;

  @Column()
  url: string;

  @Column()
  title: string;

  @Column({ nullable: true })
  description: string;

  @Column({ nullable: true })
  additions: number;

  @Column()
  userLogin: string;

  @Column()
  installationId: number;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @Column({ nullable: true })
  mergedDate: Date;

  static generateToken = generateToken<GithubPullToken>('gp_');
}
