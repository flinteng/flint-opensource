import { generateToken } from '@backend/common/generateToken';
import { Feedback } from '@backend/feedback/feedback.entity';
import { Organization } from '@backend/organizations/organization.entity';
import { SurveyParticipant } from '@backend/surveys/survey-participant.entity';
import {
  IQuestionResponse,
  QuestionResponseToken,
} from '@shared/question_response';
import { QuestionToken } from '@shared/questions';
import { ISurveyParticipant, SurveyParticipantToken } from '@shared/surveys';
import {
  FeedbackToken,
  FeedbackVisibility,
  IFeedback,
  IOrganization,
  OrganizationToken,
} from '@shared/types';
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

@Entity()
export class QuestionResponse implements IQuestionResponse {
  @PrimaryColumn()
  token: QuestionResponseToken;

  @Column()
  organizationToken: OrganizationToken;

  @ManyToOne(() => Organization, { onUpdate: 'CASCADE' })
  @JoinColumn({
    foreignKeyConstraintName: 'fk_question_response_organizationtoken',
  })
  organization: IOrganization;

  @Column({ nullable: true })
  questionToken?: QuestionToken;

  @Column({ nullable: true })
  feedbackToken?: FeedbackToken;

  @ManyToOne(() => Feedback, { nullable: true, onUpdate: 'CASCADE' })
  @JoinColumn({
    foreignKeyConstraintName: 'fk_question_response_feedbackToken',
  })
  feedback?: IFeedback;

  @Column({ nullable: true })
  surveyParticipantToken?: SurveyParticipantToken;

  @ManyToOne(() => SurveyParticipant)
  surveyParticipant?: ISurveyParticipant;

  @Column({ nullable: true, default: FeedbackVisibility.MANAGER_ONLY })
  visibility?: FeedbackVisibility;

  @Column({ nullable: true })
  text?: string;

  @Column({ nullable: true })
  rating?: number;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  static generateToken = generateToken<QuestionResponseToken>('qr_');
}
