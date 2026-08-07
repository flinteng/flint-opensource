import { Comment } from '@backend/comments/comment.entity';
import { Injectable } from '@nestjs/common';
import {
  DataSource,
  EntitySubscriberInterface,
  EventSubscriber,
  InsertEvent,
} from 'typeorm';

import { ReflectionResponse } from './reflection_response.entity';
import { ReflectionsService } from './reflections.service';

@Injectable()
@EventSubscriber()
export class CommentSubscriber implements EntitySubscriberInterface<Comment> {
  constructor(
    datasource: DataSource,
    private readonly reflectionsService: ReflectionsService,
  ) {
    datasource.subscribers.push(this);
  }

  listenTo() {
    return Comment;
  }

  afterInsert(event: InsertEvent<Comment>) {
    const comment = event.entity;
    if (ReflectionResponse.isToken(comment.entityToken)) {
      this.reflectionsService.sendCommentReceivedNotification(
        comment.entityToken,
        comment,
      );
    }
  }
}
