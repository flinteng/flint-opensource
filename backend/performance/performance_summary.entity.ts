import { generateToken } from '@backend/common/generateToken';
import { ChatCompletion } from '@backend/openai/chat_completion.entity';
import { User } from '@backend/users/user.entity';
import { IChatCompletion } from '@shared/completions';
import {
  IPerformanceSummary,
  IPerformanceSummaryResponse,
  PerformanceSummaryResponseToken,
  PerformanceSummaryToken,
} from '@shared/performance';
import { QuestionToken } from '@shared/questions';
import { IUser, OrganizationToken, UserToken } from '@shared/types';
import { Exclude } from 'class-transformer';
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  JoinTable,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class PerformanceSummary implements IPerformanceSummary {
  @PrimaryColumn()
  token: PerformanceSummaryToken;

  @ManyToOne(() => User)
  @JoinTable()
  user: IUser;

  @Column({ nullable: true })
  name?: string;

  @Column()
  startDate: string;

  @Column()
  endDate: string;

  @Column({ nullable: true })
  entriesJson?: string;

  @OneToMany(() => PerformanceSummaryResponse, (response) => response.summary)
  responses: IPerformanceSummaryResponse[];

  @Column()
  organizationToken: OrganizationToken;

  @Column({ nullable: true })
  hiddenDate?: Date;

  @Column({ nullable: true })
  hiddenBy?: UserToken;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  static generateToken = generateToken<PerformanceSummaryToken>('ps_');
}

@Entity()
export class PerformanceSummaryResponse implements IPerformanceSummaryResponse {
  @PrimaryColumn()
  token: PerformanceSummaryResponseToken;

  @Column()
  questionToken: QuestionToken;

  @Column()
  prompt: string;

  @Column()
  response: string;

  @ManyToOne(() => PerformanceSummary)
  summary: IPerformanceSummary;

  @OneToOne(() => ChatCompletion)
  @JoinColumn()
  @Exclude()
  completion: IChatCompletion;

  @Column()
  organizationToken: OrganizationToken;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  static generateToken = generateToken<PerformanceSummaryResponseToken>('psr_');
}
