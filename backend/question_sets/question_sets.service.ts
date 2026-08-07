import { Question } from '@backend/questions/question.entity';
import { QuestionsService } from '@backend/questions/questions.service';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QuestionSetToken, sortQuestions } from '@shared/questionSets';
import { IQuestion, QuestionToken } from '@shared/questions';
import { OrganizationToken } from '@shared/types';
import { omit } from 'lodash';
import { DataSource, EntityManager, Equal, Repository } from 'typeorm';

import {
  managerReviewQuestionSets,
  obsoleteManagerFeedbackRequestQuestionSets,
  obsoleteReflectionQuestionSets,
  peerFeedbackRequestQuestionSets,
  selfReviewQuestionSets,
} from './hardCodedQuestionSets';
import { QuestionSet } from './question_set.entity';

@Injectable()
export class QuestionSetsService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(QuestionSet)
    private readonly questionSets: Repository<QuestionSet>,
    private readonly questionsService: QuestionsService,
  ) {}

  async getByToken(
    questionSetToken: QuestionSetToken,
    entityManager?: EntityManager,
  ) {
    if (!questionSetToken) {
      return;
    }

    const hardcodedQuestionSet =
      obsoleteManagerFeedbackRequestQuestionSets.find(
        (questionSet) => questionSet.token === questionSetToken,
      ) ??
      peerFeedbackRequestQuestionSets.find(
        (questionSet) => questionSet.token === questionSetToken,
      ) ??
      managerReviewQuestionSets.find(
        (questionSet) => questionSet.token === questionSetToken,
      ) ??
      selfReviewQuestionSets.find(
        (questionSet) => questionSet.token === questionSetToken,
      ) ??
      obsoleteReflectionQuestionSets.find(
        (questionSet) => questionSet.token === questionSetToken,
      );

    if (hardcodedQuestionSet) {
      hardcodedQuestionSet.sortedQuestions = hardcodedQuestionSet.questions.map(
        (question) => question.token,
      );
      hardcodedQuestionSet.readonly = true;
      return hardcodedQuestionSet;
    }

    const repository =
      entityManager?.getRepository(QuestionSet) ?? this.questionSets;
    return await repository.findOne({
      where: { token: Equal(questionSetToken) },
      relations: {
        questions: {
          scale: true,
        },
      },
      order: {
        questions: {
          scale: {
            value: 'ASC',
          },
        },
      },
    });
  }

  async getSortedQuestions(questionSetToken: QuestionSetToken) {
    const questionSet = await this.getByToken(questionSetToken);
    return sortQuestions(questionSet);
  }

  async createCycleQuestionSet(
    organizationToken: OrganizationToken,
    entityManager?: EntityManager,
  ) {
    const repository =
      entityManager?.getRepository(QuestionSet) ?? this.questionSets;
    const token = QuestionSet.generateToken();
    await repository.insert({
      token,
      organizationToken,
    });
    return await this.getByToken(token, entityManager);
  }

  async addQuestion(
    questionSetToken: QuestionSetToken,
    questionAttributes: Partial<IQuestion>,
    organizationToken: OrganizationToken,
    correlationToken?: QuestionToken,
  ) {
    const questionSet = await this.questionSets.findOne({
      where: {
        token: Equal(questionSetToken),
        organizationToken: Equal(organizationToken),
      },
      relations: {
        questions: true,
      },
    });
    if (!questionSet) {
      throw new BadRequestException();
    }

    const position = questionSet.questions ? questionSet.questions.length : 0;

    const question = await this.questionsService.insert({
      ...questionAttributes,
      position,
      organizationToken: questionSet.organizationToken,
      correlationToken,
    });
    if (!questionSet.questions) {
      questionSet.questions = [question];
    } else {
      questionSet.questions.push(question);
    }
    questionSet.sortedQuestions.push(question.token);
    await this.questionSets.save(questionSet);
    return question;
  }

  async cloneQuestion(
    questionSetToken: QuestionSetToken,
    questionToken: QuestionToken,
    organizationToken: OrganizationToken,
  ) {
    const questionSet = await this.questionSets.findOne({
      where: {
        token: Equal(questionSetToken),
        organizationToken: Equal(organizationToken),
      },
      relations: {
        questions: true,
      },
    });
    const question = await this.questionsService.getByToken(questionToken);
    if (
      !questionSet ||
      !question ||
      !questionSet.questions ||
      questionSet.questions.length === 0
    ) {
      throw new BadRequestException();
    }

    if (!questionSet.questions.find((q) => q.token === question.token)) {
      throw new BadRequestException('Question does not exist on this survey');
    }

    const questionAttributes = omit(question, [
      'token',
      'correlationToken',
      'createdDate',
      'updatedDate',
      'position',
    ]);
    const clonedQuestion = await this.questionsService.insert({
      ...questionAttributes,
      organizationToken: questionSet.organizationToken,
    });

    return await this.dataSource.transaction(async (entityManager) => {
      questionSet.questions.push(clonedQuestion);
      for (let i = 0; i < questionSet.questions.length; i++) {
        questionSet.questions[i].position = i;
      }

      const insertPosition = questionSet.sortedQuestions.findIndex(
        (token) => token === questionToken,
      );
      questionSet.sortedQuestions = [
        ...questionSet.sortedQuestions.slice(0, insertPosition + 1),
        clonedQuestion.token,
        ...questionSet.sortedQuestions.slice(insertPosition + 1),
      ];

      await entityManager.getRepository(Question).save(questionSet.questions);
      await entityManager.getRepository(QuestionSet).save(questionSet);
      return question;
    });
  }

  async removeQuestion(
    questionSetToken: QuestionSetToken,
    questionToken: QuestionToken,
    organizationToken: OrganizationToken,
  ) {
    await this.dataSource.transaction(async (entityManager) => {
      const questionSetRepository = entityManager.getRepository(QuestionSet);
      await this.questionsService.delete(questionToken, entityManager);
      const questionSet = await questionSetRepository.findOne({
        where: {
          token: questionSetToken,
          organizationToken,
        },
        relations: {
          questions: true,
        },
      });
      if (!questionSet) {
        throw new NotFoundException();
      }

      questionSet.sortedQuestions = questionSet.sortedQuestions.filter(
        (token) => token !== questionToken,
      );
      questionSet.questions = questionSet.questions.filter(
        (question) => question.token !== questionToken,
      );
      await questionSetRepository.save(questionSet);
    });
  }

  async sortQuestions(
    questionSetToken: QuestionSetToken,
    organizationToken: OrganizationToken,
    sortedQuestions: QuestionToken[],
  ) {
    const questionSet = await this.questionSets.findOne({
      where: {
        token: Equal(questionSetToken),
        organizationToken,
      },
    });
    questionSet.sortedQuestions = sortedQuestions;
    await this.questionSets.save(questionSet);
    return questionSet;
  }

  async cloneQuestionSet(
    sourceQuestionSetToken: QuestionSetToken,
    destinationQuestionSetToken: QuestionSetToken,
    entityManager: EntityManager,
    counterpartTokenMap?: Record<QuestionToken, QuestionToken>,
  ) {
    const repository = entityManager.getRepository(QuestionSet);
    const source = await this.getByToken(sourceQuestionSetToken, entityManager);
    if (!source) {
      return { destination: null, oldToNewMap: {} };
    }

    const destination = await repository.findOne({
      where: { token: Equal(destinationQuestionSetToken) },
    });

    destination.questions = [];
    const oldToNewMap: Record<QuestionToken, QuestionToken> = {};
    for (const question of source.questions) {
      const copiedAttributes = omit(question, [
        'createdDate',
        'updatedDate',
        'deletedDate',
        'organizationToken',
        'token',
      ]);

      // Remap counterpartQuestionToken if it exists and we have a map
      let remappedCounterpartToken = copiedAttributes.counterpartQuestionToken;
      if (
        counterpartTokenMap &&
        copiedAttributes.counterpartQuestionToken &&
        counterpartTokenMap[copiedAttributes.counterpartQuestionToken]
      ) {
        remappedCounterpartToken =
          counterpartTokenMap[copiedAttributes.counterpartQuestionToken];
      }

      const newQuestion = await this.questionsService.insert(
        {
          ...copiedAttributes,
          counterpartQuestionToken: remappedCounterpartToken,
          correlationToken: question.correlationToken ?? question.token,
          organizationToken: destination.organizationToken,
        },
        entityManager,
      );
      oldToNewMap[question.token] = newQuestion.token;
      destination.questions.push(newQuestion);
    }

    if (source.sortedQuestions) {
      destination.sortedQuestions = source.sortedQuestions.map(
        (token) => oldToNewMap[token],
      );
    } else {
      // if cloning from hardcoded question sets, infer sortedQuestions from order of questions array
      destination.sortedQuestions = source.questions.map(
        (oldQuestion) => oldToNewMap[oldQuestion.token],
      );
    }
    await repository.save(destination);
    return { destination, oldToNewMap };
  }

  async getPeerQuestionSets() {
    return peerFeedbackRequestQuestionSets;
  }

  async getSelfQuestionSets() {
    return selfReviewQuestionSets;
  }

  async getManagerQuestionSets() {
    return managerReviewQuestionSets;
  }
}
