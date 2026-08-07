import { generateToken } from '@backend/common/generateToken';
import { QuestionSet } from '@backend/question_sets/question_set.entity';
import { QuestionType } from '@shared/QuestionType';
import { isToken } from '@shared/isToken';
import { IQuestionSet } from '@shared/questionSets';
import { IQuestion, IRawQuestion, QuestionToken } from '@shared/questions';
import {
  DisplayDirection,
  FavorabilityDirection,
  Rating,
  RatingScale,
} from '@shared/rating_scales';
import { OrganizationToken } from '@shared/types';
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class Question implements IRawQuestion {
  @PrimaryColumn()
  token: QuestionToken;

  @Column()
  type: QuestionType;

  @Column()
  text?: string;

  @OneToMany(
    () => QuestionRating,
    (questionRating) => questionRating.question,
    { cascade: ['remove'] },
  )
  scale?: RatingScale;

  @ManyToOne(() => QuestionSet)
  questionSet?: IQuestionSet;

  @Column({ default: 'o_default' })
  organizationToken: OrganizationToken;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  @Column({ default: 0 })
  position: number;

  @Column({ default: false })
  required: boolean;

  /* Only applies to rating questions. */
  @Column({ nullable: true })
  displayDirection?: DisplayDirection;

  /* Only applies to rating questions. */
  @Column({ nullable: true })
  favorabilityDirection?: FavorabilityDirection;

  @Column({ nullable: true })
  correlationToken?: QuestionToken;

  @Column({ nullable: true })
  counterpartQuestionToken?: QuestionToken;

  static generateToken = generateToken<QuestionToken>('q_');
  static isToken = isToken<QuestionToken>('q_');
}

@Entity()
export class QuestionRating implements Rating {
  @PrimaryColumn()
  token: string;

  @Column()
  label: string;

  @Column()
  value: number;

  @ManyToOne(() => Question)
  question: IQuestion;

  static generateToken = generateToken<QuestionToken>('qr_');
}
