import { ChannelMessageElement } from './messages/ChannelMessageElement';
import { toMessageReferences } from './toMessageReferences';

describe('toMessageReferences', () => {
  test('earliest message per thread is used', async () => {
    const threadTs = '1.012';
    const ts1 = '1.100';
    const ts2 = '1.101';
    const ts3 = '1.200';

    const messages: ChannelMessageElement[] = [
      mockMessage({ ts: ts2, thread_ts: threadTs }),
      mockMessage({ ts: ts1, thread_ts: threadTs }),
      mockMessage({ ts: ts3 }),
    ];

    const { referencedMessages, filteredTs } = toMessageReferences(
      [ts1, ts2],
      messages,
    );
    expect(filteredTs).toEqual([ts1]);
    expect(Object.keys(referencedMessages)).toEqual([ts1]);
  });
});

export const mockMessage = (
  attrs: Partial<ChannelMessageElement>,
): ChannelMessageElement => {
  return {
    ...attrs,
  } as any;
};
