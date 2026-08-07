import { OrganizationsModule } from '@backend/organizations/organizations.module';
import { Module } from '@nestjs/common';

import { AlignmentSettingsService } from './alignment.settings.service';

@Module({
  imports: [OrganizationsModule],
  providers: [AlignmentSettingsService],
  exports: [AlignmentSettingsService],
})
export class AlignmentSettingsModule {}
