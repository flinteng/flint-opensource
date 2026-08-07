import { generateToken } from '@backend/common/generateToken';
import { User } from '@backend/users/user.entity';
import {
  AlignmentEnrollmentToken,
  IAlignmentConfiguration,
} from '@shared/alignment';
import { isToken } from '@shared/isToken';
import { IUser, OrganizationToken, UserToken } from '@shared/types';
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

import { AlignmentConfiguration } from './alignment_configuration.entity';

@Entity()
@Index(
  'unq_alignment_enrollment_organizationToken_userToken',
  ['organizationToken', 'userToken'],
  {
    unique: true,
    where: '"deletedDate" IS NULL',
  },
)
export class AlignmentEnrollment {
  @PrimaryColumn()
  token: AlignmentEnrollmentToken;

  @Column()
  organizationToken: OrganizationToken;

  @ManyToOne(() => AlignmentConfiguration)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_alignment_enrollment_configurationToken',
  })
  configuration: IAlignmentConfiguration;

  @Column()
  userToken: UserToken;

  @ManyToOne(() => User)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_alignment_enrollment_userToken',
  })
  user: IUser;

  @Column()
  enrolledAt: Date;

  @Column()
  isWelcomeSent: boolean;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  static generateToken = generateToken<AlignmentEnrollmentToken>('ale_');
  static isToken = isToken<AlignmentEnrollmentToken>('ale_');
}
