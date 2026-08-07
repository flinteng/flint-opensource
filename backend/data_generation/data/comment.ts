import { TestDataClient } from '../test_data_client';
import { TestReactable, TestReaction } from './reaction';
import { TestUser } from './user';

export interface TestCommentable {
  comments: () => Promise<TestComment[]>;
  addComment: (
    user: TestUser,
    text: string,
    creationDate?: Date,
  ) => Promise<TestComment>;
}

export interface TestComment extends TestReactable {
  readonly token: string;
}

export class RealTestComment implements TestComment {
  constructor(
    readonly token: string,
    private readonly testDataClient: TestDataClient,
  ) {}

  async addReaction(user: TestUser, emoji: string): Promise<void> {
    await this.testDataClient.addReaction(user, this, emoji);
  }

  async reactions(): Promise<TestReaction[]> {
    return await this.testDataClient.getReactions(this);
  }
}
