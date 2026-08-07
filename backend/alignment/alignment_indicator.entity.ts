import { generateToken } from '@backend/common/generateToken';
import { Organization } from '@backend/organizations/organization.entity';
import { User } from '@backend/users/user.entity';
import {
  AlignmentIndicatorToken,
  AlignmentState,
  AlignmentType,
  IAlignmentIndicatorData,
  IBaseAlignmentIndicator,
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
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
@Index(
  // Truncated name since we have index name length limits.
  'unq_alignment_indicator_organizationToken_userToken_type_nullDe',
  ['organizationToken', 'userToken', 'type'],
  {
    unique: true,
    where: '"deletedDate" IS NULL',
  },
)
export class AlignmentIndicator implements IBaseAlignmentIndicator {
  @PrimaryColumn()
  token: AlignmentIndicatorToken;

  @Column()
  organizationToken: OrganizationToken;

  @Column()
  userToken: UserToken;

  @ManyToOne(() => User)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_alignment_indicator_userToken',
  })
  user: IUser;

  // The user's manager at the time this `AlignmentIndicator` was evaluated.
  @Column({ nullable: true })
  managerToken?: UserToken;

  @ManyToOne(() => Organization)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_alignment_indicator_organizationToken',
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

  static generateToken = generateToken<AlignmentIndicatorToken>('ali_');
  static isToken = isToken<AlignmentIndicatorToken>('ali_');
}
