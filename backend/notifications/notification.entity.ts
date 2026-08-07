import { generateToken } from '@backend/common/generateToken';
import {
  INotification,
  NotificationStatus,
  NotificationTransport,
  NotificationType,
} from '@shared/notitifications';
import { OrganizationToken, UserToken } from '@shared/types';
import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class Notification implements INotification {
  @PrimaryColumn()
  token: string;

  @Column()
  type: NotificationType;

  @Column({ default: NotificationStatus.CREATED })
  status: NotificationStatus;

  @Column({ nullable: true })
  userToken?: UserToken;

  @Column()
  organizationToken: OrganizationToken;

  @Column({ nullable: true })
  slackChannel?: string;

  @Column({ nullable: true })
  error?: string;

  @Column()
  content: string;

  @Column({ default: NotificationTransport.SLACK })
  transport: NotificationTransport;

  @Column({ nullable: true })
  resentFrom?: string;

  @Column({ nullable: true })
  resentBy?: string;

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  static generateToken = generateToken<string>('n_');
}
