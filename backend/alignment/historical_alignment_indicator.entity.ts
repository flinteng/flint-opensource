import { generateToken } from '@backend/common/generateToken';
import { Organization } from '@backend/organizations/organization.entity';
import { User } from '@backend/users/user.entity';
import {
  AlignmentIndicatorToken,
  AlignmentState,
  AlignmentType,
  HistoricalAlignmentIndicatorToken,
  IAlignmentIndicatorData,
  IHistoricalAlignmentIndicator,
} from '@shared/alignment';
import { isToken } from '@shared/isToken';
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
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class HistoricalAlignmentIndicator
  implements IHistoricalAlignmentIndicator
{
  @PrimaryColumn()
  token: HistoricalAlignmentIndicatorToken;

  @Column()
  alignmentIndicatorToken: AlignmentIndicatorToken;

  @Column()
  organizationToken: OrganizationToken;

  @Column()
  userToken: UserToken;

  @ManyToOne(() => User)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_historical_alignment_indicator_userToken',
  })
  user: IUser;

  // The user's manager at the time this `HistoricalAlignmentIndicator` was evaluated.
  @Column({ nullable: true })
  managerToken?: UserToken;

  @ManyToOne(() => Organization)
  @JoinColumn({
    foreignKeyConstraintName:
      'fk_historical_alignment_indicator_organizationToken',
  })
  organization: IOrganization;

  @Column()
  type: AlignmentType;

  @Column()
  state: AlignmentState;

  @Column()
  lastEvaluatedDate: Date;

  @Column('jsonb', { nullable: true })
  data: IAlignmentIndicatorData;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  static generateToken =
    generateToken<HistoricalAlignmentIndicatorToken>('hai_');

  static isToken = isToken<HistoricalAlignmentIndicatorToken>('hai_');
}
