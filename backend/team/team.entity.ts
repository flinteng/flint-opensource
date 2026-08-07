import { generateToken } from '@backend/common/generateToken';
import { Organization } from '@backend/organizations/organization.entity';
import { User } from '@backend/users/user.entity';
import { isToken } from '@shared/isToken';
import { TeamSource } from '@shared/teams';
import {
  IOrganization,
  ITeam,
  IUser,
  OrganizationToken,
  TeamToken,
  UserToken,
} from '@shared/types';
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class Team implements ITeam {
  @PrimaryColumn()
  token: TeamToken;

  @Column({ nullable: true })
  name?: string;

  @ManyToOne(() => User)
  @JoinColumn()
  manager: IUser;

  @Column({ nullable: true })
  managerToken: UserToken;

  @ManyToOne(() => User)
  @JoinColumn()
  hrbp?: IUser;

  @ManyToMany(() => User, (user) => user.teams)
  @JoinTable()
  members: IUser[];

  @Column()
  organizationToken: OrganizationToken;

  @ManyToOne(() => Organization, { onUpdate: 'CASCADE' })
  @JoinColumn({
    foreignKeyConstraintName: 'fk_team_organizationtoken',
  })
  organization?: IOrganization;

  @Column({ default: TeamSource.MANUAL })
  source: TeamSource;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate: Date;

  static generateToken = generateToken<TeamToken>('tm_');
  static isToken = isToken<TeamToken>('tm_');
}
