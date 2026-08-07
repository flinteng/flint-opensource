import { ImpactToken } from '@shared/impacts';
import { FeedbackVisibility } from '@shared/types';

import { TestDataClient } from '../test_data_client';
import { TestComment, TestCommentable } from './comment';
import { TestQuestionResponse } from './feedback';
import { TestReactable, TestReaction } from './reaction';
import { TestUser } from './user';

export interface ImpactFeedbackResponse {
  text: string;
  visibility: FeedbackVisibility;
}

export interface TestImpact extends TestCommentable, TestReactable {
  // collaborators: () => Promise<TestUser[]>;
  readonly token: ImpactToken;

  addFeedback: (
    user: TestUser,
    feedback: {
      strength?: ImpactFeedbackResponse;
      opportunity?: ImpactFeedbackResponse;
    },
    creationDate?: Date,
  ) => Promise<{
    strength?: TestQuestionResponse;
    opportunity?: TestQuestionResponse;
  }>;
}

export class RealTestImpact implements TestImpact {
  constructor(
    readonly token: ImpactToken,
    private readonly testDataClient: TestDataClient,
  ) {}

  async addFeedback(
    user: TestUser,
    feedback: {
      strength?: ImpactFeedbackResponse;
      opportunity?: ImpactFeedbackResponse;
    },
    creationDate?: Date,
  ): Promise<{
    strength?: TestQuestionResponse;
    opportunity?: TestQuestionResponse;
  }> {
    return await this.testDataClient.upsertAccomplishmentFeedback(
      user,
      this,
      creationDate,
      feedback.strength,
      feedback.opportunity,
    );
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

  async reactions(): Promise<TestReaction[]> {
    return await this.testDataClient.getReactions(this);
  }

  async addReaction(user: TestUser, emote: string): Promise<void> {
    await this.testDataClient.addReaction(user, this, emote);
  }
}
