import {
  IReflectionResponse,
  REFLECTION_ADDITIONAL_THOUGHTS_QUESTION_TOKEN,
  REFLECTION_EXPECTATIONS_QUESTION_TOKEN,
  REFLECTION_PROGRESS_QUESTION_TOKEN,
  ReflectionResponseToken,
  ReflectionToken,
} from '@shared/reflections';
import { groupBy } from 'lodash';

import { TestDataClient } from '../test_data_client';
import { TestComment, TestCommentable } from './comment';
import { TestReactable, TestReaction } from './reaction';
import { TestUser } from './user';

export interface TestReflection {
  readonly token: ReflectionToken;

  readonly expectationsResponse?: TestReflectionResponse;
  readonly progressResponse?: TestReflectionResponse;
  readonly additionalThoughtsResponse?: TestReflectionResponse;
}

export class RealTestReflection implements TestReflection {
  readonly expectationsResponse?: TestReflectionResponse;
  readonly progressResponse?: TestReflectionResponse;
  readonly additionalThoughtsResponse?: TestReflectionResponse;

  constructor(
    readonly token: ReflectionToken,
    responses: IReflectionResponse[],
    private readonly testDataClient: TestDataClient,
  ) {
    const groupedResponses = groupBy(responses, 'questionToken');
    const rawExpectationsResponse =
      groupedResponses?.[REFLECTION_EXPECTATIONS_QUESTION_TOKEN]?.[0];
    this.expectationsResponse = rawExpectationsResponse
      ? new RealTestReflectionResponse(
          rawExpectationsResponse.token,
          this.testDataClient,
        )
      : null;

    const rawProgressResponse =
      groupedResponses?.[REFLECTION_PROGRESS_QUESTION_TOKEN]?.[0];
    this.progressResponse = rawProgressResponse
      ? new RealTestReflectionResponse(
          rawProgressResponse.token,
          this.testDataClient,
        )
      : null;

    const rawAdditionalThoughtsResponse =
      groupedResponses?.[REFLECTION_ADDITIONAL_THOUGHTS_QUESTION_TOKEN]?.[0];
    this.additionalThoughtsResponse = rawAdditionalThoughtsResponse
      ? new RealTestReflectionResponse(
          rawAdditionalThoughtsResponse.token,
          this.testDataClient,
        )
      : null;
  }
}

export interface TestReflectionResponse extends TestCommentable, TestReactable {
  readonly token: ReflectionResponseToken;
}

export class RealTestReflectionResponse implements TestReflectionResponse {
  constructor(
    readonly token: ReflectionResponseToken,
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
