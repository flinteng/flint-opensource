import {
  AlignmentConfigurationToken,
  IAlignmentConfiguration,
  generateAlignmentConfigurationToken,
  isAlignmentConfigurationToken,
} from '@shared/alignment';
import { GroupToken } from '@shared/groups';
import { OrganizationToken } from '@shared/types';
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class AlignmentConfiguration implements IAlignmentConfiguration {
  @PrimaryColumn()
  token: AlignmentConfigurationToken;

  @Column()
  groupToken: GroupToken;

  @Column()
  organizationToken: OrganizationToken;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  static generateToken = generateAlignmentConfigurationToken;
  static isToken = isAlignmentConfigurationToken;
}
