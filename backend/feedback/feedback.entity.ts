import { generateToken } from '@backend/common/generateToken';
import { FeedbackRequest } from '@backend/feedback/feedback_request.entity';
import { Impact } from '@backend/impacts/impact.entity';
import { ReviewCycle } from '@backend/review-cycles/review-cycle.entity';
import { IImpact } from '@shared/impacts';
import { QuestionSetToken } from '@shared/questionSets';
import { IQuestionResponse } from '@shared/question_response';
import { QuestionToken } from '@shared/questions';
import { IReviewCycle, ReviewCycleToken } from '@shared/review-cycles';
import {
  FeedbackRequestToken,
  FeedbackToken,
  FeedbackType,
  FeedbackVisibility,
  IFeedback,
  IFeedbackRequest,
  OrganizationToken,
  UserToken,
} from '@shared/types';
import { Exclude } from 'class-transformer';
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

import { QuestionResponse } from '../questions/question_response.entity';

export const FEEDBACK_TOKEN_PREFIX = 'f_';
export const FEEDBACK_TOKEN_REGEX = /^f_([a-zA-Z0-9_-]){8}$/;

@Entity()
export class Feedback implements IFeedback {
  @PrimaryColumn()
  token: FeedbackToken;

  @Column()
  organizationToken: OrganizationToken;

  @Column()
  receiverToken: UserToken;

  @Column()
  giverToken: UserToken;

  @Column({ nullable: true })
  text?: string;

  @Column({ nullable: true })
  questionToken?: QuestionToken;

  @Column({ nullable: true })
  templateToken?: QuestionSetToken;

  @OneToMany(
    () => QuestionResponse,
    (response: QuestionResponse) => response.feedback,
  )
  responses: IQuestionResponse[];

  @Column({ default: FeedbackType.FEEDBACK })
  type: FeedbackType;

  @Column({ default: FeedbackVisibility.MANAGER_ONLY })
  @Exclude()
  visibility: FeedbackVisibility;

  @Column({ nullable: true, unique: false })
  feedbackRequestToken?: FeedbackRequestToken;

  @OneToOne(() => FeedbackRequest, { createForeignKeyConstraints: false })
  @JoinColumn()
  feedbackRequest?: IFeedbackRequest;

  @Column({ nullable: true })
  entityToken?: string;

  @ManyToOne(() => Impact)
  @JoinColumn({ name: 'entityToken' })
  impact?: IImpact;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  @ManyToOne(() => ReviewCycle)
  @JoinColumn()
  reviewCycle?: IReviewCycle;

  @Column({ nullable: true })
  reviewCycleToken?: ReviewCycleToken;

  @Column({ default: false })
  isDraft: boolean;

  static generateToken = generateToken<FeedbackToken>('f_');
}
