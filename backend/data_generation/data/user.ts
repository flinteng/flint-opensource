import { CreateGoalRequest } from '@shared/goals';
import { IImpact } from '@shared/impacts';
import { QuestionToken } from '@shared/questions';
import {
  REFLECTION_ADDITIONAL_THOUGHTS_QUESTION_TOKEN,
  REFLECTION_EXPECTATIONS_QUESTION_TOKEN,
  REFLECTION_PROGRESS_QUESTION_TOKEN,
  UpdateReflectionRequest,
} from '@shared/reflections';
import { UserToken } from '@shared/types';

import { TestDataClient } from '../test_data_client';
import { RealTestGoal, TestGoal } from './goal';
import { TestImpact } from './impact';
import { TestReflection } from './reflection';

export interface TestUser {
  readonly token: UserToken;
  createAccomplishment: (
    impact: Partial<IImpact>,
    collaborators: TestUser[],
    creationDate?: Date,
  ) => Promise<TestImpact>;
  listReflections: (target: TestUser) => Promise<TestReflection[]>;
  updateReflection: (
    reflection: TestReflection,
    request: Omit<UpdateReflectionRequest, 'responses'>,
    responses: {
      expectations: string;
      progress: string;
      additionalThoughts?: string;
    },
  ) => Promise<TestReflection>;
  createGoal: (
    request: CreateGoalRequest,
    authorUser?: TestUser,
  ) => Promise<TestGoal>;
}

export class RealTestUser implements TestUser {
  constructor(
    readonly token: UserToken,
    private readonly testDataClient: TestDataClient,
  ) {}

  async createAccomplishment(
    accomplishment: Partial<IImpact>,
    collaborators: TestUser[],
    creationDate?: Date,
  ): Promise<TestImpact> {
    return await this.testDataClient.createAccomplishment(
      this.token,
      accomplishment,
      collaborators,
      creationDate,
    );
  }

  async updateReflection(
    reflection: TestReflection,
    request: Omit<UpdateReflectionRequest, 'responses'>,
    responses: {
      expectations: string;
      progress: string;
      additionalThoughts: string;
    },
  ): Promise<TestReflection> {
    const responseInputs = [
      {
        type: 'text',
        questionToken: REFLECTION_EXPECTATIONS_QUESTION_TOKEN as QuestionToken,
        content: responses.expectations,
      },
      {
        type: 'text',
        questionToken: REFLECTION_PROGRESS_QUESTION_TOKEN as QuestionToken,
        content: responses.progress,
      },
      {
        type: 'text',
        questionToken:
          REFLECTION_ADDITIONAL_THOUGHTS_QUESTION_TOKEN as QuestionToken,
        content: responses.additionalThoughts,
      },
    ];
    return await this.testDataClient.updateReflection(this, reflection, {
      ...request,
      responses: responseInputs as any,
    });
  }

  async listReflections(target: TestUser): Promise<TestReflection[]> {
    return await this.testDataClient.listReflections(this, target);
  }

  async createGoal(request: CreateGoalRequest, authorUser?: TestUser) {
    const goal = await this.testDataClient.createGoal(
      authorUser?.token ?? this.token,
      request,
    );
    return new RealTestGoal(goal.token, this.testDataClient);
  }
}
