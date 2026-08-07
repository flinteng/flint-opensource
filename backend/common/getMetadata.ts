import { Reflector } from '@nestjs/core';

export function getMetadata<T>(
  reflector: Reflector,
  key: string,
  // eslint-disable-next-line @typescript-eslint/ban-types
  methodRef: Function,
): T | undefined {
  const isObject =
    typeof methodRef === 'object'
      ? methodRef !== null
      : typeof methodRef === 'function';

  return isObject ? reflector.get(key, methodRef) : undefined;
}
