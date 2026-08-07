import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  DataSource,
  EntityMetadata,
  EntitySubscriberInterface,
  InsertEvent,
  ObjectLiteral,
  UpdateEvent,
} from 'typeorm';

import { AuditColumnOptions } from './audit.decorator';
import { AuditService } from './audit.service';
import { TypeOrmEntityTarget, isConcreteTarget } from './typeorm';

interface AuditSpec {
  target: any;
  entityTokenProperty: string;
  columns: string[];
}

interface AuditEntity {
  entityToken: string;
  entity: any;
}

interface AuditableEvent {
  metadata: EntityMetadata;
  entity: ObjectLiteral | undefined;
}

@Injectable()
export class AuditSubscriber implements EntitySubscriberInterface<any> {
  private static readonly subscriptions = new Map<any, AuditSpec>();

  private readonly logger = new Logger(AuditSubscriber.name);
  constructor(
    @Inject(DataSource) readonly dataSource: DataSource,
    private readonly auditService: AuditService,
  ) {
    // Add the subscriber at initialization as a workaround to allow
    // injection on subscribers.
    // https://github.com/nestjs/typeorm/pull/27#issuecomment-431296683
    dataSource.subscribers.push(this);
  }

  static subscribeColumn(
    entityType: TypeOrmEntityTarget,
    column: string,
    { entityToken }: AuditColumnOptions,
  ) {
    const subscription = AuditSubscriber.subscriptions.get(
      entityType.constructor,
    );
    if (!subscription) {
      AuditSubscriber.subscriptions.set(entityType.constructor, {
        target: entityType,
        entityTokenProperty: entityToken ? column : '',
        columns: [column],
      });
      return;
    }
    if (entityToken && subscription.entityTokenProperty !== '') {
      throw new Error('Can not have two entity tokens set in @AuditableColumn');
    }
    if (entityToken) {
      subscription.entityTokenProperty = column;
    }
    subscription.columns.push(column);
  }

  async afterInsert(event: InsertEvent<any>) {
    const auditEntity = this.filterAudited(event);
    if (!auditEntity) {
      return;
    }
    if (!event.entity) {
      this.logger.log(
        `Missing entity when inserting to ${event.metadata.tableName}, skipping audit logging`,
      );
      return;
    }

    this.auditService.recordCreate({
      transactionManager: event.manager,
      ...auditEntity,
    });
  }

  async afterUpdate(event: UpdateEvent<any>) {
    const auditEntity = this.filterAudited(event);
    if (!auditEntity) {
      return;
    }
    if (!event.entity) {
      this.logger.log(
        `Missing entity when updating ${event.metadata.tableName}, skipping audit logging`,
      );
      return;
    }

    this.auditService.recordUpdate({
      transactionManager: event.manager,
      ...auditEntity,
    });
  }

  private filterAudited(event: AuditableEvent): AuditEntity {
    const target = event.metadata.target;
    if (!isConcreteTarget(event.metadata.target)) {
      return null;
    }
    const spec = AuditSubscriber.subscriptions.get(target);
    if (!spec) {
      return null;
    }
    const entity = event.entity;
    const entityToken = entity[spec.entityTokenProperty];
    const filteredEntity = {};

    for (const column of spec.columns) {
      filteredEntity[column] = entity[column];
    }

    return {
      entityToken,
      entity: filteredEntity,
    };
  }
}
