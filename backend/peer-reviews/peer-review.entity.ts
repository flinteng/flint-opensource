import { generateToken } from '@backend/common/generateToken';
import { ReviewCycle } from '@backend/review-cycles/review-cycle.entity';
import { User } from '@backend/users/user.entity';
import { isToken } from '@shared/isToken';
import {
  IPeerReview,
  IReviewCycle,
  PeerReviewToken,
  PeerSelectionMethod,
  ReviewCycleToken,
  ShareMode,
} from '@shared/review-cycles';
import { IUser, OrganizationToken } from '@shared/types';
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class PeerReview implements IPeerReview {
  @PrimaryColumn()
  token: PeerReviewToken;

  @ManyToOne(() => User)
  @JoinColumn()
  user?: IUser;

  @ManyToMany(() => User)
  @JoinTable()
  selectedPeers?: IUser[];

  @ManyToMany(() => User)
  @JoinTable()
  approvedPeers?: IUser[];

  @Column({ nullable: true })
  reviewCycleToken?: ReviewCycleToken;

  @ManyToOne(() => ReviewCycle)
  @JoinColumn()
  reviewCycle?: IReviewCycle;

  @Column({ nullable: true })
  organizationToken?: OrganizationToken;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  @Column({ nullable: true })
  requestPeersDate?: Date;

  @Column({ nullable: true })
  peersSelectedDate?: Date;

  @Column({ nullable: true })
  peersApprovedDate?: Date;

  @Column({ nullable: true })
  feedbackRequestedDate?: Date;

  @Column({ nullable: true })
  feedbackReleasedDate?: Date;

  @Column({ default: ShareMode.SHARED })
  shareMode: ShareMode;

  @Column({ nullable: true })
  selectionMethod?: PeerSelectionMethod;

  static generateToken = generateToken<PeerReviewToken>('pr_');
  static isToken = isToken<PeerReviewToken>('pr_');
}
