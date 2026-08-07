import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import {
  BadRequestException,
  Controller,
  Get,
  Param,
  UseGuards,
} from '@nestjs/common';
import {
  Feature,
  IFeatureOverride,
  IFeatureValue,
  featureDefaults,
} from '@shared/features';
import {
  FLINT_INTERNAL_USER_ROLES,
  OrganizationToken,
  isOrganizationToken,
} from '@shared/types';
import { Dictionary, keyBy } from 'lodash';

import { FeaturesService } from './features.service';

@Controller('features')
@UseGuards(RolesGuard)
@Roles(...FLINT_INTERNAL_USER_ROLES)
export class FeaturesController {
  constructor(private readonly featuresService: FeaturesService) {}

  @Get('organization/:organization')
  async getOrganizationFeatures(
    @Param('organization') organizationToken?: OrganizationToken,
  ): Promise<{
    featureDefaults: Record<Feature, IFeatureValue>;
    featureOverrides: Dictionary<IFeatureOverride>;
  }> {
    if (!organizationToken || !isOrganizationToken(organizationToken)) {
      throw new BadRequestException('Invalid organizationToken');
    }
    const overrides = await this.featuresService
      .getOverrides(organizationToken)
      .then((overrides) => keyBy(overrides, 'feature'));

    return {
      featureDefaults,
      featureOverrides: overrides,
    };
  }
}
