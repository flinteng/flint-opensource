import { UsersModule } from '@backend/users/users.module';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Reaction } from './reaction.entity';
import { ReactionsController } from './reactions.controller';
import { ReactionsService } from './reactions.service';

@Module({
  providers: [ReactionsService],
  exports: [ReactionsService],
  imports: [TypeOrmModule.forFeature([Reaction]), UsersModule],
  controllers: [ReactionsController],
})
export class ReactionsModule {}
