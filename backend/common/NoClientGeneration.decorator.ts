// This decorator is checked by /client-gen/generate.ts.
// if the decorator is on a method then client-gen
// will not generate code to call the method.
export function NoClientGeneration(): MethodDecorator {
  return (
    target: any,
    propertyKey: string | symbol,
    descriptor: TypedPropertyDescriptor<any>,
  ) => {
    return descriptor;
  };
}
