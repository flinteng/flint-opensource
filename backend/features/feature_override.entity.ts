import { generateToken } from '@backend/common/generateToken';
import { Feature, IFeatureOverride } from '@shared/features';
import { OrganizationToken, UserToken } from '@shared/types';
import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
@Unique('unq_feature_entity_token', ['feature', 'entityToken'])
export class FeatureOverride implements IFeatureOverride {
  @PrimaryColumn()
  token: string;

  @Column()
  feature: Feature;

  @Column()
  entityToken: UserToken | OrganizationToken;

  @Column({ nullable: true })
  numberValue?: number;

  @Column({ nullable: true })
  stringValue?: string;

  @Column({ nullable: true })
  booleanValue?: boolean;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  static generateToken = generateToken<string>('fo_');
}
