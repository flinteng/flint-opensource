import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Question, QuestionRating } from './question.entity';
import { QuestionsService } from './questions.service';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([Question, QuestionRating])],
  providers: [QuestionsService],
  exports: [QuestionsService],
  controllers: [],
})
export class QuestionsModule {}
