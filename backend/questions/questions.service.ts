import { TransactionalEntityManager } from '@backend/common/typeorm';
import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { mapByToken } from '@shared/mapByToken';
import { IQuestion, IRawQuestion, QuestionToken } from '@shared/questions';
import { RatingScale } from '@shared/rating_scales';
import { OrganizationToken } from '@shared/types';
import { EntityManager, ILike, In, Repository } from 'typeorm';

import { hardcodedQuestionMap } from './hardcodedQuestionMap';
import { Question, QuestionRating } from './question.entity';

@Injectable()
export class QuestionsService {
  constructor(
    @InjectRepository(Question)
    private readonly questions: Repository<Question>,
    @InjectRepository(QuestionRating)
    private readonly questionRatings: Repository<QuestionRating>,
  ) {}

  find(query?: string) {
    if (!query) {
      return this.questions.find();
    }

    return this.questions.find({
      where: [
        {
          token: query as any,
        },
        {
          text: ILike(`%query%`),
        },
      ],
    });
  }

  getByToken(token: QuestionToken) {
    return this.questions.findOne({
      where: { token },
      relations: ['scale'],
    });
  }

  async insert(
    questionAttributes: Partial<IRawQuestion>,
    entityManager?: EntityManager,
  ): Promise<IQuestion> {
    const questionRepository =
      entityManager?.getRepository(Question) ?? this.questions;
    const questionRatingsRepository =
      entityManager?.getRepository(QuestionRating) ?? this.questionRatings;
    let scale: QuestionRating[] = [];
    if (questionAttributes?.scale) {
      scale = await Promise.all(
        questionAttributes.scale.map((scaleRating: QuestionRating) => {
          return questionRatingsRepository.create({
            ...scaleRating,
            token: QuestionRating.generateToken(),
          });
        }),
      );
      await questionRatingsRepository.save(scale);
    }

    const token = Question.generateToken();
    await questionRepository.insert({
      correlationToken: token,
      ...questionAttributes,
      token,
      scale: [],
    });
    const question = await questionRepository.findOne({
      where: { token },
      relations: ['scale'],
    });
    if (!question) {
      throw new InternalServerErrorException();
    }

    question.scale = scale;
    questionRepository.save(question);
    return question as IQuestion;
  }

  async update(
    token: QuestionToken,
    questionAttributes: Partial<Question>,
  ): Promise<IQuestion> {
    const question = await this.getByToken(token);
    if (!question) {
      throw new BadRequestException();
    }

    if (questionAttributes.scale) {
      // remove old ratings
      await this.questionRatings.delete({ question: { token } });
      // re-add all new ones
      const ratings: RatingScale = questionAttributes.scale;
      let scale: QuestionRating[];
      if (ratings) {
        scale = await Promise.all(
          ratings.map((scaleRating: QuestionRating) => {
            return this.questionRatings.create({
              ...scaleRating,
              token: QuestionRating.generateToken(),
            });
          }),
        );
        await this.questionRatings.save(scale);
        question.scale = scale;
      }
    }
    if (questionAttributes.text) {
      question.text = questionAttributes.text;
    }
    if (questionAttributes.required !== undefined) {
      question.required = questionAttributes.required;
    }
    if (questionAttributes.displayDirection !== undefined) {
      question.displayDirection = questionAttributes.displayDirection;
    }
    if (questionAttributes.favorabilityDirection !== undefined) {
      question.favorabilityDirection = questionAttributes.favorabilityDirection;
    }
    if (questionAttributes.counterpartQuestionToken !== undefined) {
      question.counterpartQuestionToken =
        questionAttributes.counterpartQuestionToken;
    }
    await this.questions.save(question);
    return question as IQuestion;
  }

  async delete(token: QuestionToken, em: TransactionalEntityManager) {
    const ratingRepository = em.getRepository(QuestionRating);
    const questionRepository = em.getRepository(Question);

    await ratingRepository.delete({ question: { token } });
    await questionRepository.delete({ token });
  }

  async sortQuestions(
    questionPositions: Record<QuestionToken, number>,
    organizationToken: OrganizationToken,
    entityManager: TransactionalEntityManager,
  ) {
    const questionRepository = entityManager.getRepository(Question);

    const tokens = Object.keys(questionPositions);
    const questions = await questionRepository.find({
      where: { token: In(tokens), organizationToken },
    });
    if (questions.length !== tokens.length) {
      throw new BadRequestException();
    }

    for (const question of questions) {
      question.position = questionPositions[question.token];
    }
    await questionRepository.save(questions);
  }

  async injectQuestions(responses: IHasQuestion[]) {
    const { unknown } = injectHardcodedQuestions(responses);
    if (unknown && unknown.size > 0) {
      const questions = await this.questions.find({
        where: {
          token: In(Array.from(unknown)),
        },
        relations: {
          scale: true,
        },
        order: {
          scale: {
            value: 'ASC',
          },
        },
      });
      const questionsMap = mapByToken(questions);
      for (const response of responses) {
        if (response.questionToken && !response.question) {
          if (questionsMap.has(response.questionToken)) {
            response.question = questionsMap.get(response.questionToken) as any;
          }
        }
      }
    }
  }
}

export interface IHasQuestion {
  questionToken?: QuestionToken;
  question?: IQuestion;
}
/**
 * @deprecated Use `QuestionService.injectQuestions()` instead of this method directly
 */
export const injectHardcodedQuestions = (responses: IHasQuestion[]) => {
  if (!responses) {
    return {};
  }

  const injected = new Set<QuestionToken>();
  const unknown = new Set<QuestionToken>();

  for (const response of responses) {
    if (response.questionToken && !response.question) {
      // This should be one of the only acceptable place to use hardcodedQuestionMap
      const hardcodedQuestion = hardcodedQuestionMap[response.questionToken];
      if (hardcodedQuestion) {
        response.question = hardcodedQuestionMap[response.questionToken];
        injected.add(response.questionToken);
      } else {
        unknown.add(response.questionToken);
      }
    }
  }

  return { injected, unknown };
};
