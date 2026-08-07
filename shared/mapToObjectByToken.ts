interface HasToken {
  token: any;
}
export function mapToObjectByToken<T extends HasToken>(
  items: T[],
): Record<T['token'], T> {
  const map: Record<string, T> = {};
  for (const item of items) {
    map[item.token] = item;
  }
  return map;
}
