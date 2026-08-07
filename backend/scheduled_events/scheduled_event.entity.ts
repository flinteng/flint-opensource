import { generateToken } from '@backend/common/generateToken';
import { isToken } from '@shared/isToken';
import {
  IRawScheduledEvent,
  ScheduledEventToken,
  ScheduledEventType,
} from '@shared/scheduled_event';
import { SupportedTimezone } from '@shared/timezones';
import { OrganizationToken } from '@shared/types';
import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class ScheduledEvent implements IRawScheduledEvent {
  @PrimaryColumn()
  token: ScheduledEventToken;

  @Column()
  organizationToken: OrganizationToken;

  @Column()
  manual: boolean;

  @Column()
  date: string;

  @Column({ nullable: true })
  hour?: number;

  @Column({ nullable: true })
  timezone?: SupportedTimezone;

  @Column({ nullable: true })
  type?: ScheduledEventType;

  @Column({ nullable: true })
  jobPayload?: string; // serialized JSON string

  @CreateDateColumn()
  createdDate: Date;

  @UpdateDateColumn()
  updatedDate: Date;

  @Column({ nullable: true })
  processedDate?: Date;

  static generateToken = generateToken<ScheduledEventToken>('se_');
  static isToken = isToken<ScheduledEventToken>('se_');
}
