import { generateToken } from '@backend/common/generateToken';
import { ReviewCycle } from '@backend/review-cycles/review-cycle.entity';
import { User } from '@backend/users/user.entity';
import { isToken } from '@shared/isToken';
import {
  IReviewCycle,
  IUpwardReview,
  ReviewCycleToken,
  ShareMode,
  UpwardReviewToken,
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
export class UpwardReview implements IUpwardReview {
  @PrimaryColumn()
  token: UpwardReviewToken;

  @ManyToOne(() => User)
  @JoinColumn()
  user: IUser;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn()
  manager?: IUser;

  @ManyToMany(() => User)
  @JoinTable()
  approvedReports: IUser[];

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
  reportsApprovedDate?: Date;

  @Column({ nullable: true })
  feedbackRequestedDate?: Date;

  @Column({ nullable: true })
  feedbackReleasedDate?: Date;

  @Column({ default: ShareMode.NOT_SHARED })
  shareMode: ShareMode;

  static generateToken = generateToken<UpwardReviewToken>('ur_');
  static isToken = isToken<UpwardReviewToken>('ur_');
}
