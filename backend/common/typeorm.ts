import { EntityManager, Raw } from 'typeorm';

// Type alias to indicate an EntityManager
// is scoped to a transaction since TypeORM
// does not expose a separate type.
export type TransactionalEntityManager = EntityManager;

export const ArrayNotEmpty = () =>
  Raw((alias) => {
    const [entityName, columnName] = alias.split('.');
    return `array_length("${entityName}"."${columnName}", 1) > 0`;
  });
