import { generateToken } from '@backend/common/generateToken';
import { Organization } from '@backend/organizations/organization.entity';
import { User } from '@backend/users/user.entity';
import { isToken } from '@shared/isToken';
import { ReflectionEnrollmentToken } from '@shared/reflections';
import {
  IOrganization,
  IUser,
  OrganizationToken,
  UserToken,
} from '@shared/types';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

import { ReflectionConfiguration } from './reflection_configuration.entity';

@Entity()
export class ReflectionEnrollment {
  @PrimaryColumn()
  token: ReflectionEnrollmentToken;

  @Column()
  organizationToken: OrganizationToken;

  @ManyToOne(() => Organization)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_reflection_enrollment_organizationToken',
  })
  organization: IOrganization;

  @ManyToOne(() => ReflectionConfiguration)
  @JoinColumn({
    foreignKeyConstraintName:
      'fk_reflection_enrollment_reflection_configuration',
  })
  configuration: ReflectionConfiguration;

  @Column()
  userToken: UserToken;

  @OneToOne(() => User)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_reflection_enrollment_user',
  })
  user: IUser;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  static generateToken = generateToken<ReflectionEnrollmentToken>('re_');
  static isToken = isToken<ReflectionEnrollmentToken>('re_');
}
