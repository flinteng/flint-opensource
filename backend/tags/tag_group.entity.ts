import { generateToken } from '@backend/common/generateToken';
import { Organization } from '@backend/organizations/organization.entity';
import { ITag, ITagGroup, TagGroupToken } from '@shared/tags';
import { IOrganization, OrganizationToken } from '@shared/types';
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

import { Tag } from './tag.entity';

@Entity()
export class TagGroup implements ITagGroup {
  @PrimaryColumn()
  token: TagGroupToken;

  @Column()
  organizationToken: OrganizationToken;

  @ManyToOne(() => Organization)
  @JoinColumn({
    foreignKeyConstraintName: 'fk_tag_group_organizationToken',
  })
  organization: IOrganization;

  @Column()
  name: string;

  @OneToMany(() => Tag, (tag) => tag.group)
  tags: ITag[];

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  static generateToken = generateToken<TagGroupToken>('tgg_');
}
