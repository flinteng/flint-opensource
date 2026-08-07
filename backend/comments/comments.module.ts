import { EventsModule } from '@backend/events/events.module';
import { ReactionsModule } from '@backend/reactions/reactions.module';
import { UsersModule } from '@backend/users/users.module';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Comment } from './comment.entity';
import { CommentsController } from './comments.controller';
import { CommentsService } from './comments.service';
import { SandboxCommentsService } from './sandbox_comments.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Comment]),
    UsersModule,
    ReactionsModule,
    EventsModule,
  ],
  providers: [CommentsService, SandboxCommentsService],
  exports: [CommentsService, SandboxCommentsService],
  controllers: [CommentsController],
})
export class CommentsModule {}
