import { QuestionResponseToken } from '@shared/question_response';
import { FeedbackToken } from '@shared/types';

import { TestDataClient } from '../test_data_client';
import { TestComment, TestCommentable } from './comment';
import { TestReactable, TestReaction } from './reaction';
import { TestUser } from './user';

export interface TestFeedback {
  readonly token: FeedbackToken;

  responses: () => Promise<TestQuestionResponse[]>;
}

export class RealTestFeedback implements TestFeedback {
  constructor(
    readonly token: FeedbackToken,
    private readonly testDataClient: TestDataClient,
  ) {}

  async responses(): Promise<TestQuestionResponse[]> {
    return await this.testDataClient.getFeedbackResponses(this);
  }
}

export interface TestQuestionResponse extends TestCommentable, TestReactable {
  readonly token: QuestionResponseToken;
}

export class RealTestQuestionResponse implements TestQuestionResponse {
  constructor(
    readonly token: QuestionResponseToken,
    private readonly testDataClient: TestDataClient,
  ) {}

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

  async reactions(): Promise<TestReaction[]> {
    return await this.testDataClient.getReactions(this);
  }

  async addReaction(user: TestUser, emote: string): Promise<void> {
    await this.testDataClient.addReaction(user, this, emote);
  }
}
