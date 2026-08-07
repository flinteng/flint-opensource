import { generateToken } from '@backend/common/generateToken';
import { Organization } from '@backend/organizations/organization.entity';
import { isToken } from '@shared/isToken';
import { IQuestion, IRankOption, QuestionToken } from '@shared/questions';
import {
  IReflection,
  IReflectionResponse,
  ReflectionResponseToken,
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

import { Reflection } from './reflection.entity';

@Entity()
export class ReflectionResponse implements IReflectionResponse {
  @PrimaryColumn()
  token: ReflectionResponseToken;

  @Column()
  organizationToken: OrganizationToken;

  @ManyToOne(() => Organization)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_reflection_organizationToken',
  })
  organization: IOrganization;

  @Column()
  questionToken: QuestionToken;

  question: IQuestion;

  @Column({ nullable: true })
  content?: string;

  @Column({ nullable: true })
  rating?: number;

  @Column('jsonb', { nullable: true })
  ranking?: Record<IRankOption['token'], number>;

  @ManyToOne(() => Reflection)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_reflection_response_reflectionToken',
  })
  reflection: IReflection;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  static generateToken = generateToken<ReflectionResponseToken>('rr_');
  static isToken = isToken<ReflectionResponseToken>('rr_');
}
