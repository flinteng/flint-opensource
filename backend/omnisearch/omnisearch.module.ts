import { OrganizationsModule } from '@backend/organizations/organizations.module';
import { UsersModule } from '@backend/users/users.module';
import { Module } from '@nestjs/common';

import { OmnisearchController } from './omnisearch.controller';

@Module({
  controllers: [OmnisearchController],
  imports: [UsersModule, OrganizationsModule],
})
export class OmnisearchModule {}
