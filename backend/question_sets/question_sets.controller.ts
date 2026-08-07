import {
  CurrentUser,
  CustomerUser,
} from '@backend/auth/current-user.decorator';
import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import {
  ICustomerUserSnapshot,
  ISessionUserSnapshot,
} from '@backend/auth/session_user';
import { QuestionsService } from '@backend/questions/questions.service';
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { IQuestionSet, QuestionSetToken } from '@shared/questionSets';
import { IQuestion, QuestionToken } from '@shared/questions';
import { CUSTOMER_ADMIN_ROLES, CUSTOMER_USER_ROLES } from '@shared/types';

import { QuestionSetsService } from './question_sets.service';

@Controller('question-sets')
export class QuestionSetsController {
  constructor(
    private readonly questionSetsService: QuestionSetsService,
    private readonly questionsService: QuestionsService,
  ) {}

  @Get('peerQuestionSets')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  peerQuestionSets(): Promise<IQuestionSet[]> {
    return this.questionSetsService.getPeerQuestionSets();
  }

  @Get('selfQuestionSets')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  selfQuestionSets(): Promise<IQuestionSet[]> {
    return this.questionSetsService.getSelfQuestionSets();
  }

  @Get('managerQuestionSets')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  managerQuestionSets(): Promise<IQuestionSet[]> {
    return this.questionSetsService.getManagerQuestionSets();
  }

  @Get(':questionSetToken')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_USER_ROLES)
  questionSet(
    @Param('questionSetToken') questionSetToken: QuestionSetToken,
  ): Promise<IQuestionSet> {
    return this.questionSetsService.getByToken(questionSetToken);
  }

  @Put(':questionSetToken/questions/positions')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async sortQuestionSet(
    @Param('questionSetToken') questionSetToken: QuestionSetToken,
    @Body() sortedQuestions: QuestionToken[],
    @CustomerUser() currentUser: ICustomerUserSnapshot,
  ) {
    return await this.questionSetsService.sortQuestions(
      questionSetToken,
      currentUser.organizationToken,
      sortedQuestions,
    );
  }

  @Post(':questionSetToken/questions')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async addQuestion(
    @Param('questionSetToken') questionSetToken: QuestionSetToken,
    @Body() questionAttributes: Partial<IQuestion>,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    return await this.questionSetsService.addQuestion(
      questionSetToken,
      questionAttributes,
      currentUser.organizationToken,
    );
  }

  @Post(':questionSetToken/questions/:questionToken/clone')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async cloneQuestion(
    @Param('questionSetToken') questionSetToken: QuestionSetToken,
    @Param('questionToken') questionToken: QuestionToken,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ): Promise<IQuestion> {
    return (await this.questionSetsService.cloneQuestion(
      questionSetToken,
      questionToken,
      currentUser.organizationToken,
    )) as any;
  }

  @Patch(':questionSetToken/questions/:questionToken')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async updateQuestion(
    @Param('questionSetToken') questionSetToken: QuestionSetToken,
    @Param('questionToken') questionToken: QuestionToken,
    @Body() questionAttributes: Partial<IQuestion>,
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ) {
    const question = await this.questionsService.getByToken(questionToken);
    if (
      !question ||
      question.organizationToken !== currentUser.organizationToken
    ) {
      throw new BadRequestException();
    }

    return await this.questionsService.update(
      questionToken,
      questionAttributes,
    );
  }

  @Delete(':questionSetToken/questions/:questionToken')
  @UseGuards(RolesGuard)
  @Roles(...CUSTOMER_ADMIN_ROLES)
  async removeQuestion(
    @Param('questionSetToken') questionSetToken: QuestionSetToken,
    @Param('questionToken') questionToken: QuestionToken,
    @CurrentUser() currentUser: ICustomerUserSnapshot,
  ) {
    return await this.questionSetsService.removeQuestion(
      questionSetToken,
      questionToken,
      currentUser.organizationToken,
    );
  }
}
