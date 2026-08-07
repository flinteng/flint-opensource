import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { FeatureBooleanValuePipe } from './FeatureBoolean.decorator';
import { FeaturesController } from './feature.controller';
import { FeatureOverride } from './feature_override.entity';
import { FeaturesService } from './features.service';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([FeatureOverride])],
  providers: [FeaturesService, FeatureBooleanValuePipe],
  exports: [FeaturesService],
  controllers: [FeaturesController],
})
export class FeaturesModule {}
