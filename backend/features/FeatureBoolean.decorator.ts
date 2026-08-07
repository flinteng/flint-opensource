import { getCurrentUser } from '@backend/auth/auth';
import {
  ExecutionContext,
  Injectable,
  PipeTransform,
  createParamDecorator,
} from '@nestjs/common';
import { Feature } from '@shared/features';
import { IUser } from '@shared/types';

import { FeaturesService } from './features.service';

@Injectable()
export class FeatureBooleanValuePipe implements PipeTransform {
  constructor(private readonly featureService: FeaturesService) {}

  async transform({ feature, user }: { feature: Feature; user: IUser }) {
    return await this.featureService.booleanValue(
      feature,
      user.organizationToken,
    );
  }
}

export const FeatureAndUser = createParamDecorator(
  (feature: Feature, ctx: ExecutionContext) => {
    return { feature, user: getCurrentUser(ctx) };
  },
);

export const FeatureBoolean = (feature: Feature) =>
  FeatureAndUser(feature, FeatureBooleanValuePipe);
