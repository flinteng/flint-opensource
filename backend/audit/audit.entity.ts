import { IEntity } from '@shared/types';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { AuditingAction } from './auditing_action';

@Entity()
export class AuditLogEntry implements IEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Index('idx_audit_log_entry_entityToken')
  @Column()
  entityToken: string;

  @Column()
  action: AuditingAction;

  @Column('jsonb', { nullable: false, default: {} })
  entity: string;

  @Index('idx_audit_log_entry_createdDate')
  @CreateDateColumn()
  createdDate: Date;

  @Index('idx_audit_log_entry_updatedDate')
  @UpdateDateColumn()
  updatedDate: Date;
}
