import { Comment } from '@backend/comments/comment.entity';
import { Injectable } from '@nestjs/common';
import { isGoalToken } from '@shared/goals';
import {
  DataSource,
  EntitySubscriberInterface,
  EventSubscriber,
  InsertEvent,
} from 'typeorm';

import { GoalsService } from './goals.service';

@Injectable()
@EventSubscriber()
export class GoalCommentSubscriber
  implements EntitySubscriberInterface<Comment>
{
  constructor(
    datasource: DataSource,
    private readonly goalsService: GoalsService,
  ) {
    datasource.subscribers.push(this);
  }

  listenTo() {
    return Comment;
  }

  afterInsert(event: InsertEvent<Comment>) {
    const comment = event.entity;
    if (isGoalToken(comment.entityToken)) {
      this.goalsService.recordGoalCommentActivity(
        comment.entityToken,
        comment.authorToken,
      );
    }
  }
}
