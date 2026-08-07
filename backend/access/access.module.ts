import { UsersModule } from '@backend/users/users.module';
import { Global, Module } from '@nestjs/common';

import { AccessService } from './access.service';

@Global()
@Module({
  providers: [AccessService],
  exports: [AccessService],
  imports: [UsersModule],
})
export class AccessModule {}
