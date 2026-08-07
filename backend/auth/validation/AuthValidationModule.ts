import { Module } from '@nestjs/common';
import { DiscoveryModule } from '@nestjs/core';

import { RolesValidationExplorer } from './RolesValidationExplorer';

@Module({
  imports: [DiscoveryModule],
  providers: [RolesValidationExplorer],
  controllers: [],
  exports: [],
})
export class AuthValidationModule {}
