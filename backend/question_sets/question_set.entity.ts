import { generateToken } from '@backend/common/generateToken';
import { Question } from '@backend/questions/question.entity';
import { IQuestionSet, QuestionSetToken } from '@shared/questionSets';
import { IQuestion, QuestionToken } from '@shared/questions';
import { OrganizationToken } from '@shared/types';
import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class QuestionSet implements IQuestionSet {
  @PrimaryColumn()
  token: QuestionSetToken;

  @OneToMany(() => Question, (question) => question.questionSet)
  questions: IQuestion[];

  @Column()
  organizationToken: OrganizationToken;

  @Column('character varying', { array: true, default: [] })
  sortedQuestions: QuestionToken[];

  @CreateDateColumn()
  createdDate: Date | string;

  @UpdateDateColumn()
  updatedDate: Date | string;

  static generateToken = generateToken<QuestionSetToken>('qs_');
}
