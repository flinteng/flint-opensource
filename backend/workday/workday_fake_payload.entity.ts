import { generateToken } from '@backend/common/generateToken';
import { IWorkdayFakePayload, WorkdayFakePayloadToken } from '@shared/workday';
import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class WorkdayFakePayload implements IWorkdayFakePayload {
  @PrimaryColumn()
  token: WorkdayFakePayloadToken;

  @Column({ unique: true })
  name: string;

  @Column()
  raw: string;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  static generateToken = generateToken<WorkdayFakePayloadToken>('wfp_');
}
