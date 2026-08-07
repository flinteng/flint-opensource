import { DataGenerationModule } from '@backend/data_generation/data_generation.module';
import { OrganizationsModule } from '@backend/organizations/organizations.module';
import { Module } from '@nestjs/common';

import { SandboxController } from './sandbox.controller';
import { SandboxService } from './sandbox.service';

@Module({
  imports: [DataGenerationModule, OrganizationsModule],
  providers: [SandboxService],
  exports: [],
  controllers: [SandboxController],
})
export class SandboxModule {}
