import { AuditSubscriber } from './audit.subscriber';
import { isConcreteTarget } from './typeorm';

export interface AuditColumnOptions {
  entityToken?: boolean;
}

export const AuditableColumn =
  (options: AuditColumnOptions = {}) =>
  (target: any, propertyName: string) => {
    if (!isConcreteTarget(target)) {
      throw new Error('can only audit non-virtual entities.');
    }
    AuditSubscriber.subscribeColumn(target, propertyName, {
      entityToken: false,
      ...options,
    });
  };
