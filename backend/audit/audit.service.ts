import { Injectable, Logger } from '@nestjs/common';
import { EntityManager } from 'typeorm';

import { AuditLogEntry } from './audit.entity';
import { AuditingAction } from './auditing_action';

export interface AuditProps {
  transactionManager: EntityManager;
  entityToken: string;
  entity: any;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  async recordCreate(props: AuditProps) {
    return await this.recordAction(AuditingAction.Create, props);
  }

  async recordUpdate(props: AuditProps) {
    return await this.recordAction(AuditingAction.Update, props);
  }

  async recordAction(
    action: AuditingAction,
    { transactionManager, entityToken, entity }: AuditProps,
  ) {
    if (!entityToken) {
      this.logger.warn(`No entityToken for action: ${action}`);
      return;
    }
    const auditLogEntry = transactionManager.create(AuditLogEntry, {
      entityToken,
      action,
      entity,
    });
    await transactionManager.save(auditLogEntry);
  }
}
