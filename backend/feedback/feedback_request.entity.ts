import { generateToken } from '@backend/common/generateToken';
import { Feedback } from '@backend/feedback/feedback.entity';
import { Organization } from '@backend/organizations/organization.entity';
import { ReviewCycle } from '@backend/review-cycles/review-cycle.entity';
import { Task } from '@backend/tasks/task.entity';
import { User } from '@backend/users/user.entity';
import { QuestionSetToken } from '@shared/questionSets';
import { QuestionToken } from '@shared/questions';
import { IReviewCycle, ReviewCycleToken } from '@shared/review-cycles';
import {
  FeedbackRequestToken,
  FeedbackType,
  FeedbackVisibility,
  IFeedback,
  IFeedbackRequest,
  IOrganization,
  ITask,
  IUser,
  OrganizationToken,
  TaskToken,
  UserToken,
} from '@shared/types';
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class FeedbackRequest implements IFeedbackRequest {
  constructor(attributes: Partial<IFeedbackRequest> = {}) {
    this.token = attributes.token;
    this.createdDate = attributes.createdDate;
    this.updatedDate = attributes.updatedDate;
    this.requesterToken = attributes.requesterToken;
    this.receiverToken = attributes.receiverToken;
    this.giverToken = attributes.giverToken;
    this.text = attributes.text;
    this.visibility = attributes.visibility;
  }

  @PrimaryColumn()
  token: FeedbackRequestToken;

  @Column()
  organizationToken: OrganizationToken;

  @ManyToOne(() => Organization, { onUpdate: 'CASCADE' })
  @JoinColumn({
    foreignKeyConstraintName: 'fk_feedback_request_organizationtoken',
  })
  organization?: IOrganization;

  @Column()
  type: FeedbackType;

  @ManyToOne(() => User)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_feedback_request_receiverToken',
  })
  receiver: IUser;

  @Column({ nullable: true })
  receiverToken: UserToken;

  @Column({ nullable: true })
  requesterToken?: UserToken;

  @ManyToOne(() => User)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_feedback_request_giverToken',
  })
  giver: IUser;

  @Column()
  giverToken: UserToken;

  @Column({ nullable: true })
  text: string;

  // Question based feedback.
  @Column({ nullable: true })
  questionToken?: QuestionToken;

  @Column({ nullable: true })
  questionPosition?: number;

  // Question set based feedback.
  @Column({ nullable: true })
  questionSetToken?: QuestionSetToken;

  @Column()
  visibility: FeedbackVisibility;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  @ManyToOne(() => Task, { onDelete: 'CASCADE' })
  task?: ITask;

  @Column({ nullable: true })
  taskToken?: TaskToken;

  @OneToOne(() => Feedback, (feedback) => feedback.feedbackRequest)
  feedback?: IFeedback;

  @ManyToOne(() => ReviewCycle)
  @JoinColumn()
  reviewCycle?: IReviewCycle;

  @Column({ nullable: true })
  reviewCycleToken?: ReviewCycleToken;

  @Column({ nullable: true })
  context?: string;

  static generateToken = generateToken<FeedbackRequestToken>('fr_');
}
