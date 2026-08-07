import { ChannelMessageElement } from './ChannelMessageElement';
import { parseGitHubMessage } from './parseGitHubMessage';

describe('parseGitHubMessage', () => {
  test('parses a message', async () => {
    const parsed = parseGitHubMessage(
      new Map([['jamesblashill', 'U04J486D1FD']]),
      PR_OPENED_MESSAGE,
    );
    expect(parsed).toBeTruthy();
    expect(parsed.title).toBe(
      '#2793 Allow performance summaries to be view by customers',
    );
    expect(parsed.description).toBe('');
    expect(parsed.githubUsername).toBe('jamesblashill');
    expect(parsed.user).toBe('U04J486D1FD');
    expect(parsed.url).toBe('https://github.com/flinteng/flint/pull/2793');
  });
  // PR merged messages don't include the full attachment.
  // In the future we may use pr merged / closed messages
  // to ignore/exclude specific `ParsedGitHubPullRequest`s
  // instead of always including any opened pull request.
  test('ignores pr merged messages', async () => {
    const parsed = parseGitHubMessage(
      new Map([['jamesblashill', 'U04J486D1FD']]),
      PR_MERGED_MESSAGE,
    );

    expect(parsed).toBeFalsy();
  });
});

const PR_OPENED_MESSAGE: ChannelMessageElement = {
  user: 'U04J486D1FD',
  type: 'message',
  ts: '1725647649.420139',
  edited: { user: 'B04HXP9Q1ML', ts: '1725648133.000000' },
  bot_id: 'B04HXP9Q1ML',
  app_id: 'A01BP7R4KNY',
  text: '',
  team: 'T04JRH9U17S',
  bot_profile: {
    id: 'B04HXP9Q1ML',
    app_id: 'A01BP7R4KNY',
    name: 'GitHub',
    icons: {
      image_36:
        'https://avatars.slack-edge.com/2020-11-25/1527503386626_319578f21381f9641cd8_36.png',
      image_48:
        'https://avatars.slack-edge.com/2020-11-25/1527503386626_319578f21381f9641cd8_48.png',
      image_72:
        'https://avatars.slack-edge.com/2020-11-25/1527503386626_319578f21381f9641cd8_72.png',
    },
    deleted: false,
    updated: 1673299837,
    team_id: 'T04JRH9U17S',
  },
  thread_ts: '1725647649.420139',
  reply_count: 1,
  reply_users_count: 1,
  latest_reply: '1725648115.133479',
  reply_users: ['U04J486D1FD'],
  is_locked: false,
  subscribed: false,
  attachments: [
    {
      id: 1,
      footer_icon: 'https://slack.github.com/static/img/favicon-neutral.png',
      // ts: 1725647646,
      color: '6f42c1',
      fallback: '[flinteng/flint] Pull request opened by jamesblashill',
      pretext:
        'Pull request opened by <https://github.com/jamesblashill|jamesblashill>',
      title:
        '<https://github.com/flinteng/flint/pull/2793|#2793 Allow performance summaries to be view by customers>',
      callback_id: 'pr-opened-interaction',
      footer: '<https://github.com/flinteng/flint|flinteng/flint>',
      mrkdwn_in: ['text'],
      actions: [
        {
          id: '1',
          name: 'comment',
          text: 'Comment',
          type: 'button',
          value:
            '{&amp;amp;quot;selectedOrg&amp;amp;quot;:&amp;amp;quot;flinteng&amp;amp;quot;,&amp;amp;quot;selectedOrgId&amp;amp;quot;:122111735,&amp;amp;quot;selectedRepo&amp;amp;quot;:&amp;amp;quot;flint&amp;amp;quot;,&amp;amp;quot;selectedRepoId&amp;amp;quot;:587045413,&amp;amp;quot;number&amp;amp;quot;:2793,&amp;amp;quot;htmlUrl&amp;amp;quot;:&amp;amp;quot;https://github.com/flinteng/flint/pull/2793&amp;amp;quot;,&amp;amp;quot;title&amp;amp;quot;:&amp;amp;quot;Allow performance summaries to be view by customers&amp;amp;quot;}',
          style: '',
        },
      ],
    },
    {
      id: 2,
      color: '28a745',
      fallback: 'All checks have passed',
      text: ':white_check_mark: All checks have passed',
      footer: '4/4 successful checks',
    },
  ],
  channel: 'C04M99ETL48',
};

const PR_MERGED_MESSAGE: ChannelMessageElement = {
  subtype: 'thread_broadcast',
  bot_id: 'B04HXP9Q1ML',
  thread_ts: '1725647649.420139',
  root: {
    type: 'message',
    ts: '1725647649.420139',
    bot_id: 'B04HXP9Q1ML',
    text: '',
    thread_ts: '1725647649.420139',
    reply_count: 1,
    reply_users_count: 1,
    latest_reply: '1725648115.133479',
    reply_users: ['U04J486D1FD'],
    subscribed: false,
  },
  type: 'message',
  ts: '1725648115.133479',
  app_id: 'A01BP7R4KNY',
  text: '',
  attachments: [
    {
      id: 1,
      footer_icon: 'https://slack.github.com/static/img/favicon-neutral.png',
      // WARNING: In reality, slack includes this is a number not a string.
      ts: '1725647646',
      color: '6f42c1',
      fallback: '[flinteng/flint] Pull request merged by jamesblashill',
      pretext:
        'Pull request merged by <https://github.com/jamesblashill|jamesblashill>',
      title:
        '<https://github.com/flinteng/flint/pull/2793|#2793 Allow performance summaries to be view by customers>',
      footer: '<https://github.com/flinteng/flint|flinteng/flint>',
    },
  ],
  channel: 'C04M99ETL48',
};
