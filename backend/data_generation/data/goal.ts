import { GoalToken, UpdateGoalRequest } from '@shared/goals';

import { TestDataClient } from '../test_data_client';
import { TestComment, TestCommentable } from './comment';
import { TestUser } from './user';

export interface TestGoal extends TestCommentable {
  readonly token: GoalToken;

  update: (
    currentUser: TestUser,
    request: UpdateGoalRequest,
  ) => Promise<TestGoal>;
}

export class RealTestGoal implements TestGoal {
  constructor(
    readonly token: GoalToken,
    private readonly testDataClient: TestDataClient,
  ) {}

  async update(
    currentUser: TestUser,
    request: UpdateGoalRequest,
  ): Promise<TestGoal> {
    await this.testDataClient.updateGoal(
      currentUser.token,
      this.token,
      request,
    );
    return this;
  }

  async comments(): Promise<TestComment[]> {
    return await this.testDataClient.getComments(this);
  }

  async addComment(
    user: TestUser,
    text: string,
    creationDate?: Date,
  ): Promise<TestComment> {
    return await this.testDataClient.addComment(user, this, text, creationDate);
  }
}
