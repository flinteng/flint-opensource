import { generateToken } from '@backend/common/generateToken';
import { INotificationTemplate } from '@shared/notitifications';
import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class NotificationTemplate implements INotificationTemplate {
  @PrimaryColumn()
  token: string;

  @Column({ unique: true })
  type: string;

  @Column()
  blocks: string;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  static generateToken = generateToken<string>('nt_');
}
