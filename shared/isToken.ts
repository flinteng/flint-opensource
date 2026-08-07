export const isToken =
  <T extends string>(prefix: string) =>
  (testToken: string): testToken is T => {
    return !!testToken && testToken.startsWith(prefix);
  };
