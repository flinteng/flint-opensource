import { generateToken } from '@backend/common/generateToken';
import { Organization } from '@backend/organizations/organization.entity';
import { QuestionResponse } from '@backend/questions/question_response.entity';
import { User } from '@backend/users/user.entity';
import { isToken } from '@shared/isToken';
import { IQuestionResponse } from '@shared/question_response';
import {
  ISurveyCycle,
  ISurveyParticipant,
  SurveyCycleToken,
  SurveyParticipantToken,
} from '@shared/surveys';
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
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

import { SurveyCycle } from './survey-cycle.entity';

@Entity()
export class SurveyParticipant implements ISurveyParticipant {
  @PrimaryColumn()
  token: SurveyParticipantToken;

  @Column()
  organizationToken: OrganizationToken;

  @ManyToOne(() => Organization)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_survey_participant_organizationToken',
  })
  organization: IOrganization;

  @Column()
  cycleToken: SurveyCycleToken;

  @ManyToOne(() => SurveyCycle)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_survey_participant_cycleToken',
  })
  cycle: ISurveyCycle;

  @Column()
  userToken: UserToken;

  @ManyToOne(() => User)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_survey_participant_userToken',
  })
  user: IUser;

  @OneToMany(() => QuestionResponse, (response) => response.surveyParticipant)
  responses?: IQuestionResponse[];

  @Column({ nullable: true })
  submittedDate?: Date;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  static generateToken = generateToken<SurveyParticipantToken>('sp_');
  static isToken = isToken<SurveyParticipantToken>('sp_');
}
