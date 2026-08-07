/* eslint-disable @typescript-eslint/ban-types */
import {
  Span as ApiSpan,
  SpanOptions,
  SpanStatusCode,
  trace,
} from '@opentelemetry/api';

const recordException = (span: ApiSpan, error: any) => {
  span.recordException(error);
  span.setStatus({ code: SpanStatusCode.ERROR, message: error.message });
};

// https://github.com/pragmaticivan/nestjs-otel/blob/main/src/tracing/decorators/span.ts
export function Span(name?: string, options: SpanOptions = {}) {
  return (
    target: any,
    propertyKey: string,
    propertyDescriptor: PropertyDescriptor,
  ) => {
    const originalFunction = propertyDescriptor.value;
    const wrappedFunction = function PropertyDescriptor(...args: any[]) {
      const tracer = trace.getTracer('web');
      const spanName = name || `${target.constructor.name}.${propertyKey}`;

      return tracer.startActiveSpan(spanName, options, (span) => {
        if (originalFunction.constructor.name === 'AsyncFunction') {
          return (
            originalFunction
              // @ts-expect-error: This is effectively library code from nestjs-otel, so we keep it as-is rather than modifying for our own build.
              .apply(this, args)
              .catch((error) => {
                recordException(span, error);
                // Throw error to propagate it further
                throw error;
              })
              .finally(() => {
                span.end();
              })
          );
        }

        try {
          // @ts-expect-error: This is effectively library code from nestjs-otel, so we keep it as-is rather than modifying for our own build.
          return originalFunction.apply(this, args);
        } catch (error) {
          recordException(span, error);
          // Throw error to propagate it further
          throw error;
        } finally {
          span.end();
        }
      });
    };
    // eslint-disable-next-line no-param-reassign
    propertyDescriptor.value = wrappedFunction;

    copyMetadataFromFunctionToFunction(originalFunction, wrappedFunction);
  };
}

// https://github.com/pragmaticivan/nestjs-otel/blob/main/src/opentelemetry.utils.ts
const copyMetadataFromFunctionToFunction = (
  originalFunction: Function,
  newFunction: Function,
): void => {
  // Get the current metadata and set onto the wrapper
  // to ensure other decorators ( ie: NestJS EventPattern / RolesGuard )
  // won't be affected by the use of this instrumentation
  Reflect.getMetadataKeys(originalFunction).forEach((metadataKey) => {
    Reflect.defineMetadata(
      metadataKey,
      Reflect.getMetadata(metadataKey, originalFunction),
      newFunction,
    );
  });
};
