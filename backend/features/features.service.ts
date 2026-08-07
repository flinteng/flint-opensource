import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Feature,
  IFeatureOverride,
  IFeatureValue,
  featureDefaults,
} from '@shared/features';
import { OrganizationToken } from '@shared/types';
import { pick } from 'lodash';
import { Equal, In, Repository } from 'typeorm';

import { FeatureOverride } from './feature_override.entity';

@Injectable()
export class FeaturesService {
  constructor(
    @InjectRepository(FeatureOverride)
    private readonly overrides: Repository<FeatureOverride>,
  ) {}

  async getFeatureValueFor(
    feature: Feature,
    organizationToken: OrganizationToken,
  ): Promise<IFeatureValue> {
    const override = await this.overrides.findOneBy({
      feature,
      entityToken: Equal(organizationToken),
    });
    if (override) {
      return pick(override, ['booleanValue', 'stringValue', 'numberValue']);
    }

    return featureDefaults[feature];
  }

  async getOverrides(organizationToken: OrganizationToken) {
    return await this.overrides.find({
      where: {
        entityToken: organizationToken,
      },
    });
  }

  async booleanValue(feature: Feature, organizationToken: OrganizationToken) {
    const value = await this.getFeatureValueFor(feature, organizationToken);
    return value.booleanValue;
  }

  async numberValue(feature: Feature, organizationToken: OrganizationToken) {
    const value = await this.getFeatureValueFor(feature, organizationToken);
    if (value.numberValue === undefined) {
      throw new Error('numberValue is required.');
    }
    return value.numberValue;
  }

  async updateOverrides(
    organizationToken: OrganizationToken,
    overrides: IFeatureOverride[],
  ) {
    const unsetOverrides = new Array<IFeatureOverride>();
    const newOverrides = new Array<IFeatureOverride>();

    for (const override of overrides) {
      if (
        override.booleanValue === undefined &&
        override.stringValue === undefined &&
        override.numberValue === undefined
      ) {
        unsetOverrides.push(override);
      } else {
        newOverrides.push(override);
      }
    }

    await this.overrides.manager.transaction(async (manager) => {
      // Delete existing overrides that were unset.
      await manager
        .createQueryBuilder()
        .delete()
        .from(FeatureOverride)
        .where({
          entityToken: organizationToken,
          feature: In(unsetOverrides.map((override) => override.feature)),
        })
        .execute();

      // Upsert overrides.
      await manager
        .createQueryBuilder()
        .insert()
        .into(FeatureOverride)
        .values(
          newOverrides.map((override) => {
            return {
              token: FeatureOverride.generateToken(),
              feature: override.feature,
              entityToken: organizationToken,
              numberValue: override.numberValue,
              stringValue: override.stringValue,
              booleanValue: override.booleanValue,
              updatedDate: () => 'CURRENT_TIMESTAMP',
            };
          }),
        )
        .orUpdate(
          ['numberValue', 'stringValue', 'booleanValue', 'updatedDate'], // update these columns if there's a conflict on (feature, entityToken).
          ['feature', 'entityToken'],
        )
        .execute();
    });

    return { newOverrides, unsetOverrides };
  }
}
