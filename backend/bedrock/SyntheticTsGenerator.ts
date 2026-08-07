const BACKWARDS_RANGE = 100_000;

export class SyntheticTsGenerator {
  private readonly seenTs = new Set<string>();
  constructor(private readonly startDate: Date) {}

  next(): string {
    let ts: string | undefined;
    for (let i = 0; i < 1000; i++) {
      ts = this.attemptNext();
      if (!this.seenTs.has(ts)) {
        this.seenTs.add(ts);
        return ts;
      }
    }
    throw new Error('Failed to generate synthetic ts after 1000 attempts.');
  }

  private attemptNext(): string {
    // Ensure Any ts we generate is below the `startDate`, so we can disambiguate between real and synthetic messages.
    const max = (this.startDate.getTime() - BACKWARDS_RANGE) / 1000;

    const decimal = Math.floor(Math.random() * 999) / 1000;
    const base = Math.floor(Math.random() * BACKWARDS_RANGE);

    return `${max - base - decimal}`;
  }
}
