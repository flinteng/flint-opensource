import { generateToken } from '@backend/common/generateToken';
import { User } from '@backend/users/user.entity';
import { isToken } from '@shared/isToken';
import { QuestionSetToken } from '@shared/questionSets';
import { ProductName } from '@shared/reflections';
import {
  IReviewCycle,
  IReviewCycleBatchEvent,
  IReviewCycleEvent,
  PeerSelectionMethod,
  ReviewCycleToken,
  ScheduleMode,
  ShareMode,
} from '@shared/review-cycles';
import { IUser, OrganizationToken } from '@shared/types';
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinTable,
  ManyToMany,
  OneToMany,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

import { ReviewCycleBatchEvent } from './review-cycle-batch-event.entity';
import { ReviewCycleEvent } from './review-cycle-event.entity';

@Entity()
export class ReviewCycle implements IReviewCycle {
  @PrimaryColumn()
  token: ReviewCycleToken;

  @Column()
  name: string;

  @Column()
  organizationToken: OrganizationToken;

  @ManyToMany(() => User)
  @JoinTable()
  participants?: IUser[];

  @Column({ default: ScheduleMode.SCHEDULED })
  scheduleMode: ScheduleMode;

  @Column({ nullable: true })
  startedDate?: Date;

  @Column({ default: false })
  peerReviewCycleEnabled: boolean;

  @Column({ nullable: true })
  peerReviewTemplateToken?: QuestionSetToken;

  @Column({ nullable: true })
  peerReviewCycleStarted?: Date;

  @Column({ nullable: true })
  peerReviewFeedbackRequested?: Date;

  @Column({ default: ShareMode.SHARED })
  peerReviewShareMode: ShareMode;

  @Column({ default: PeerSelectionMethod.SELF_WITH_APPROVAL })
  peerReviewSelectionMethod: PeerSelectionMethod;

  @Column({ default: 0 })
  peerReviewMaxPeersPerParticipant: number;

  @Column({ default: 0 })
  peerReviewMaxRequestsPerPeer: number;

  @Column({ nullable: true })
  selfReflectionQuestionSetToken?: QuestionSetToken;

  @Column({ default: false })
  selfReflectionCycleEnabled: boolean;

  @Column({ nullable: true })
  selfReflectionCycleStarted?: Date;

  @Column({ default: ProductName.REVIEW })
  selfReflectionProductName: ProductName;

  @Column({ nullable: true })
  managerReflectionQuestionSetToken?: QuestionSetToken;

  @Column({ default: ProductName.REVIEW })
  managerReviewProductName: ProductName;

  @Column({ default: false })
  managerReflectionCycleEnabled: boolean;

  @Column({ nullable: true })
  managerReflectionCycleStarted?: Date;

  @Column({ nullable: true })
  peerSelectionStartDate?: Date;

  @Column({ nullable: true })
  peerSelectionEndDate?: Date;

  @Column({ nullable: true })
  peerApprovalStartDate?: Date;

  @Column({ nullable: true })
  peerApprovalEndDate?: Date;

  @Column({ nullable: true })
  peerFeedbackStartDate?: Date;

  @Column({ nullable: true })
  peerFeedbackEndDate?: Date;

  @Column({ nullable: true })
  selfReviewStartDate?: Date;

  @Column({ nullable: true })
  selfReviewEndDate?: Date;

  @Column({ nullable: true })
  managerReviewStartDate?: Date;

  @Column({ nullable: true })
  managerReviewEndDate?: Date;

  @Column({ default: false })
  upwardReviewCycleEnabled: boolean;

  @Column({ nullable: true })
  upwardReviewQuestionSetToken?: QuestionSetToken;

  @Column({ nullable: true })
  upwardReviewCycleStarted?: Date;

  @Column({ nullable: true })
  upwardReviewFeedbackRequested?: Date;

  @Column({ default: ShareMode.NOT_SHARED })
  upwardReviewShareMode: ShareMode;

  @Column({ nullable: true })
  reportApprovalStartDate?: Date;

  @Column({ nullable: true })
  reportApprovalEndDate?: Date;

  @Column({ nullable: true })
  upwardFeedbackStartDate?: Date;

  @Column({ nullable: true })
  upwardFeedbackEndDate?: Date;

  @OneToMany(() => ReviewCycleEvent, (event) => event.reviewCycle)
  events?: IReviewCycleEvent[];

  @OneToMany(() => ReviewCycleBatchEvent, (event) => event.reviewCycle)
  batchEvents?: IReviewCycleBatchEvent[];

  @Column({ nullable: true })
  sharedByDate?: Date;

  @Column({ nullable: true })
  closedDate?: Date;

  @Column({ default: true })
  introNotificationEnabled: boolean;

  @Column({ default: true })
  peerReviewInIntro: boolean;

  @Column({ default: true })
  upwardReviewInIntro: boolean;

  @Column({ default: true })
  selfReflectionInIntro: boolean;

  @Column({ default: true })
  managerReflectionInIntro: boolean;

  @Column({ nullable: true })
  notificationHour?: number;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  static generateToken = generateToken<ReviewCycleToken>('rc_');
  static isToken = isToken<ReviewCycleToken>('rc_');
}
