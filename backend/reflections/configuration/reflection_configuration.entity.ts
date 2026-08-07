import { generateToken } from '@backend/common/generateToken';
import { Organization } from '@backend/organizations/organization.entity';
import { isToken } from '@shared/isToken';
import { ReflectionConfigurationToken } from '@shared/reflections';
import { IOrganization, OrganizationToken } from '@shared/types';
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  OneToMany,
  OneToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

import { ReflectionEnrollment } from './reflection_enrollment.entity';
import { ReflectionScheduleEvent } from './reflection_schedule_event.entity';

@Entity()
export class ReflectionConfiguration {
  @PrimaryColumn()
  token: ReflectionConfigurationToken;

  @Column()
  organizationToken: OrganizationToken;

  @OneToOne(() => Organization)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_reflection_configuration_organizationToken',
  })
  organization: IOrganization;

  @OneToMany(
    () => ReflectionEnrollment,
    (enrollment) => enrollment.configuration,
  )
  enrollments: ReflectionEnrollment[];

  @OneToMany(() => ReflectionScheduleEvent, (event) => event.configuration)
  events: ReflectionScheduleEvent[];

  @Column()
  enabled: boolean;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  static generateToken = generateToken<ReflectionConfigurationToken>('rc_');
  static isToken = isToken<ReflectionConfigurationToken>('rc_');
}
