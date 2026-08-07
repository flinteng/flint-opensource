export interface TypeOrmEntityTarget {
  constructor: new () => any;
}

// We call TypeORM targets that are not virtual (junction tables, ...) "concrete".
export function isConcreteTarget(target: any): target is TypeOrmEntityTarget {
  return target?.constructor !== undefined;
}
