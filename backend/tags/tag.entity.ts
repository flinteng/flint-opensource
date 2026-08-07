import { generateToken } from '@backend/common/generateToken';
import { Organization } from '@backend/organizations/organization.entity';
import { ITag, ITagGroup, TagToken } from '@shared/tags';
import { IOrganization, OrganizationToken } from '@shared/types';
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

import { TagGroup } from './tag_group.entity';

@Entity()
export class Tag implements ITag {
  @PrimaryColumn()
  token: TagToken;

  @Column()
  organizationToken: OrganizationToken;

  @ManyToOne(() => Organization)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_tag_organizationToken',
  })
  organization: IOrganization;

  @ManyToOne(() => TagGroup)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_tag_groupToken',
  })
  group: ITagGroup;

  @Column()
  label: string;

  @Column({ default: '' })
  description: string;

  @Column()
  position: number;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  static generateToken = generateToken<TagToken>('tg_');
}
