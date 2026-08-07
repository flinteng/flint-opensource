import { TransactionalEntityManager } from '@backend/common/typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { UserFeedbackResponse } from '@shared/feedback';
import { FeedbackToken, FeedbackVisibility, IFeedback } from '@shared/types';
import { FindOptionsWhere, In, Repository } from 'typeorm';

import { QuestionResponse } from '../questions/question_response.entity';

@Injectable()
export class QuestionResponseService {
  constructor(
    @InjectRepository(QuestionResponse)
    private readonly questionResponses: Repository<QuestionResponse>,
  ) {}

  async upsertResponse(
    feedback: IFeedback,
    response: UserFeedbackResponse,
    transactionalEntityManager?: TransactionalEntityManager,
  ) {
    const repository =
      transactionalEntityManager?.getRepository(QuestionResponse) ??
      this.questionResponses;

    const questionResponse = await repository.findOne({
      where: {
        organizationToken: feedback.organizationToken,
        feedbackToken: feedback.token,
        questionToken: response.questionToken,
      },
    });
    if (!questionResponse) {
      await this.create(feedback, response, transactionalEntityManager);
    } else if (!response.text && !response.rating) {
      await repository.softRemove(questionResponse);
    } else {
      await this.updateResponse(
        questionResponse,
        response,
        transactionalEntityManager,
      );
    }
  }

  async deleteByFeedback(
    feedbackTokens: FeedbackToken[],
    transactionalEntityManager?: TransactionalEntityManager,
  ) {
    const repository =
      transactionalEntityManager?.getRepository(QuestionResponse) ??
      this.questionResponses;
    await repository.softDelete({
      feedbackToken: In(feedbackTokens),
    });
  }

  async updateVisibility(
    where: FindOptionsWhere<QuestionResponse>,
    visibility: FeedbackVisibility,
  ) {
    await this.questionResponses
      .createQueryBuilder()
      .update()
      .set({
        visibility,
        updatedDate: () => '"updatedDate"',
      })
      .where(where)
      .execute();
  }

  private async create(
    feedback: IFeedback,
    response: UserFeedbackResponse,
    transactionalEntityManager?: TransactionalEntityManager,
  ) {
    const repository =
      transactionalEntityManager?.getRepository(QuestionResponse) ??
      this.questionResponses;
    await repository.insert({
      ...response,
      feedback,
      token: QuestionResponse.generateToken(),
      organizationToken: feedback.organizationToken,
    });
  }

  private async updateResponse(
    questionResponse: QuestionResponse,
    { text, rating, visibility }: UserFeedbackResponse,
    transactionalEntityManager?: TransactionalEntityManager,
  ) {
    const repository =
      transactionalEntityManager?.getRepository(QuestionResponse) ??
      this.questionResponses;

    questionResponse.text = text;
    questionResponse.rating = rating;
    questionResponse.visibility = visibility;

    await repository.save(questionResponse);
  }
}
