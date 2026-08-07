interface SuccessApiResult<T> {
  result: T;
  error?: never;
}

interface ErrorApiResult<E> {
  result?: never;
  error: E;
}

export type ApiResult<T, E> = NonNullable<
  SuccessApiResult<T> | ErrorApiResult<E>
>;
