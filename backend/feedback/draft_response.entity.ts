import { generateToken } from '@backend/common/generateToken';
import { QuestionToken } from '@shared/questions';
import { IDraftResponse, OrganizationToken } from '@shared/types';
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class DraftResponse implements IDraftResponse {
  @PrimaryColumn()
  token: string;

  @Column()
  entityToken: string;

  @Column()
  organizationToken: OrganizationToken;

  @Column()
  questionToken: QuestionToken;

  @Column({ nullable: true })
  text?: string;

  @Column({ nullable: true })
  rating?: number;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @DeleteDateColumn()
  deletedDate?: Date;

  static generateToken = generateToken<string>('dr_');
}
