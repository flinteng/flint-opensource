import { generateToken } from '@backend/common/generateToken';
import { Organization } from '@backend/organizations/organization.entity';
import { isToken } from '@shared/isToken';
import {
  IReflectionScheduleEvent,
  ReflectionScheduleEventToken,
} from '@shared/reflections';
import { IOrganization, OrganizationToken } from '@shared/types';
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

import { ReflectionConfiguration } from './reflection_configuration.entity';

@Entity()
export class ReflectionScheduleEvent implements IReflectionScheduleEvent {
  @PrimaryColumn()
  token: ReflectionScheduleEventToken;

  @Column()
  organizationToken: OrganizationToken;

  @ManyToOne(() => Organization)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_reflection_schedule_event_organizationToken',
  })
  organization: IOrganization;

  @ManyToOne(() => ReflectionConfiguration)
  @JoinColumn({
    foreignKeyConstraintName:
      'fk_reflection_schedule_event_reflection_configuration',
  })
  configuration: ReflectionConfiguration;

  @Column()
  title: string;

  @Column()
  startDate: Date;

  @Column()
  endDate: Date;

  @Column()
  dueDate: Date;

  @Column()
  draftDate: Date;

  @Column({ nullable: true })
  draftCreatedDate: Date;

  @Column()
  taskDate: Date;

  @Column({ nullable: true })
  taskCreatedDate: Date;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  static generateToken = generateToken<ReflectionScheduleEventToken>('rse_');
  static isToken = isToken<ReflectionScheduleEventToken>('rse_');
}
