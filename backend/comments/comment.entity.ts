import { generateToken } from '@backend/common/generateToken';
import { Organization } from '@backend/organizations/organization.entity';
import { User } from '@backend/users/user.entity';
import { IComment } from '@shared/comments';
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
export class Comment implements IComment {
  @PrimaryColumn()
  token: string;

  @Column({ nullable: true })
  organizationToken: OrganizationToken;

  @ManyToOne(() => Organization, { onDelete: 'CASCADE', onUpdate: 'CASCADE' })
  @JoinColumn({
    foreignKeyConstraintName: 'fk_comment_organizationtoken',
  })
  organization?: IOrganization;

  @Column()
  authorToken: UserToken;

  @ManyToOne(() => User)
  author: IUser;

  @Column()
  entityToken: string;

  @Column()
  text: string;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  static generateToken = generateToken<string>('co_');
}
