import { Injectable } from '@nestjs/common';
import { FeedbackToken } from '@shared/types';
import { DataSource } from 'typeorm';

import { QuestionResponse } from '../questions/question_response.entity';
import { Feedback } from './feedback.entity';

@Injectable()
export class SandboxFeedbackService {
  constructor(private readonly datasource: DataSource) {}

  async adjustCreationDate(token: FeedbackToken, date: Date) {
    await this.datasource.transaction(async (transactionalEntityManager) => {
      const feedbackRepository =
        transactionalEntityManager.getRepository(Feedback);
      const questionResponseRepository =
        transactionalEntityManager.getRepository(QuestionResponse);

      const feedback = await feedbackRepository.findOneOrFail({
        where: { token },
        relations: ['responses'],
      });
      feedback.createdDate = date;
      feedback.updatedDate = date;

      await feedbackRepository.save(feedback);
      for (const response of feedback.responses) {
        response.createdDate = date;
        response.updatedDate = date;
      }
      await questionResponseRepository.save(feedback.responses);
    });
  }
}
