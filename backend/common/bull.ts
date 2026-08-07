// eslint-disable-next-line @typescript-eslint/no-restricted-imports
import { Process, ProcessOptions } from '@nestjs/bull';
import { SpanOptions } from '@opentelemetry/api';

import { Span } from './span';

export function ProcessTraced(options?: {
  span: { name: string; options: SpanOptions };
  process: ProcessOptions;
}) {
  return (
    target: any,
    propertyKey: string,
    propertyDescriptor: PropertyDescriptor,
  ) => {
    Process(options?.process)(target, propertyKey, propertyDescriptor);
    Span(options?.span?.name, options?.span?.options)(
      target,
      propertyKey,
      propertyDescriptor,
    );
  };
}
