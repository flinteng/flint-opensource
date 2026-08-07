import {
  NameMapping,
  parseLinearTicketCreated,
  parseLinearTicketStateChanged,
} from './linear';
import { ChannelMessageElement } from './messages/ChannelMessageElement';

describe('linear', () => {
  it('parses created tickets', async () => {
    const mapping: NameMapping = {
      'james blashill': 'U01234',
    };
    const ticket = parseLinearTicketCreated(mapping, TICKET_CREATED_MESSAGE);
    expect(ticket).toBeTruthy();
    expect(ticket.ticketId).toBe('ENG-11');
    expect(ticket.ticketName).toBe(
      'Test manual upward feedback cycle on staging',
    );
    expect(ticket.assigneeSlackId).toBe('U01234');
  });

  it('finds tickets with state changes', async () => {
    const mapping: NameMapping = {
      'james blashill': 'U01234',
    };
    const ticket = parseLinearTicketStateChanged(
      mapping,
      TICKET_STATE_CHANGE_MESSAGE,
    );
    expect(ticket).toBeTruthy();
    expect(ticket.ticketId).toBe('ENG-12');
    expect(ticket.ticketName).toBe(
      'Cloning cycles without a upward feedback question set fails',
    );
    expect(ticket.assigneeSlackId).toBe('U01234');
  });
});

const TICKET_STATE_CHANGE_MESSAGE = {
  subtype: 'bot_message',
  text: 'James Blashill changed issue status to Done in Engineering team',
  attachments: [
    {
      id: 1,
      blocks: [
        {
          type: 'section',
          block_id: 'Kh3Wi',
          text: {
            type: 'mrkdwn',
            text: '<https://linear.app/flintorg/issue/ENG-12/cloning-cycles-without-a-upward-feedback-question-set-fails|ENG-12 Cloning cycles without a upward feedback question set fails>',
            verbatim: true,
          },
        },
        {
          type: 'context',
          block_id: 'kZLmO',
          elements: [
            { type: 'mrkdwn', text: '*Priority*  Urgent', verbatim: false },
            {
              type: 'mrkdwn',
              text: '*Assignee*  James Blashill',
              verbatim: false,
            },
            {
              type: 'mrkdwn',
              text: '*Project*  Upward feedback in review cycles',
              verbatim: false,
            },
          ],
        },
      ],
      color: '#5e6ad2',
      fallback:
        'ENG-12 Cloning cycles without a upward feedback question set fails',
    },
  ],
  type: 'message',
  ts: '1730467853.941809',
  bot_id: 'B07UGJFQTFC',
  blocks: [
    {
      type: 'section',
      block_id: 'TjK6l',
      text: {
        type: 'mrkdwn',
        text: ':white_check_mark:  *James Blashill* changed issue status to *Done* in <https://linear.app/flintorg/team/ENG/all|Engineering> team',
        verbatim: true,
      },
    },
  ],
  channel: 'C07UA0836EA',
} as ChannelMessageElement;

const TICKET_CREATED_MESSAGE = {
  subtype: 'bot_message',
  text: 'James Blashill created an issue in the Engineering team',
  attachments: [
    {
      id: 1,
      blocks: [
        {
          type: 'section',
          block_id: 'pAEcN',
          text: {
            type: 'mrkdwn',
            text: '<https://linear.app/flintorg/issue/ENG-11/test-manual-upward-feedback-cycle-on-staging|ENG-11 Test manual upward feedback cycle on staging>',
            verbatim: true,
          },
        },
        {
          type: 'section',
          block_id: 'mGWq7',
          text: {
            type: 'mrkdwn',
            text: '1.  Test\n2.  Eat lunch',
            verbatim: true,
          },
        },
        {
          type: 'context',
          block_id: 'v8pyk',
          elements: [
            { type: 'mrkdwn', text: '*State*  Todo', verbatim: false },
            { type: 'mrkdwn', text: '*Priority*  High', verbatim: false },
            {
              type: 'mrkdwn',
              text: '*Assignee*  James Blashill',
              verbatim: false,
            },
            {
              type: 'mrkdwn',
              text: '*Project*  Upward feedback in review cycles',
              verbatim: false,
            },
          ],
        },
        {
          type: 'context',
          block_id: 'NKqXW',
          elements: [
            {
              type: 'mrkdwn',
              text: '<https://linear.app/team/ENG|Engineering> | <!date^1730465922^{date_short_pretty} {time}|November 1, 2024>',
              verbatim: false,
            },
          ],
        },
        {
          type: 'actions',
          block_id: '5DRvl',
          elements: [
            {
              type: 'button',
              action_id: 'subscribeIssue',
              text: { type: 'plain_text', text: 'Subscribe', emoji: true },
              value: 'f2e3aae3-730b-411c-9e60-375ad7789e0c',
            },
            {
              type: 'static_select',
              action_id: 'changeStatus.f2e3aae3-730b-411c-9e60-375ad7789e0c',
              placeholder: {
                type: 'plain_text',
                text: 'Change status',
                emoji: true,
              },
              initial_option: {
                text: { type: 'plain_text', text: 'Todo', emoji: true },
                value: '32a6b29c-eafd-44ce-9a10-fe597ec67b5a',
              },
              options: [
                {
                  text: { type: 'plain_text', text: 'Backlog', emoji: true },
                  value: '07b2bd20-aae3-4ade-9722-2b68dd8f5592',
                },
                {
                  text: { type: 'plain_text', text: 'Todo', emoji: true },
                  value: '32a6b29c-eafd-44ce-9a10-fe597ec67b5a',
                },
                {
                  text: {
                    type: 'plain_text',
                    text: 'In Progress',
                    emoji: true,
                  },
                  value: 'b500c17d-7f31-4d94-8663-ffdbe4a34bf9',
                },
                {
                  text: { type: 'plain_text', text: 'In Review', emoji: true },
                  value: '88da1f2d-9c38-41fe-beda-459a5c904287',
                },
                {
                  text: { type: 'plain_text', text: 'Done', emoji: true },
                  value: '3e93733a-5adf-4fcf-a1f9-1b950cf457f8',
                },
                {
                  text: { type: 'plain_text', text: 'Canceled', emoji: true },
                  value: '6f42c734-8b2c-4639-ae94-a93729668048',
                },
                {
                  text: { type: 'plain_text', text: 'Duplicate', emoji: true },
                  value: '04c35247-f2b4-4321-99a4-7fab9dbad02f',
                },
              ],
            },
            {
              type: 'overflow',
              action_id: 'moreActions.f2e3aae3-730b-411c-9e60-375ad7789e0c',
              options: [
                {
                  text: { type: 'plain_text', text: 'Comment', emoji: true },
                  value: 'newComment',
                },
                {
                  text: {
                    type: 'plain_text',
                    text: 'Assign to me',
                    emoji: true,
                  },
                  value: 'assignIssueToMe',
                },
                {
                  text: {
                    type: 'plain_text',
                    text: 'Unsubscribe',
                    emoji: true,
                  },
                  value: 'unsubscribeIssue',
                },
                {
                  text: {
                    type: 'plain_text',
                    text: 'Sync thread...',
                    emoji: true,
                  },
                  value: 'syncThreadAfterCreation',
                },
              ],
            },
          ],
        },
      ],
      color: '#2d1c9c',
      fallback: 'ENG-11 Test manual upward feedback cycle on staging',
    },
  ],
  type: 'message',
  ts: '1730465930.802309',
  bot_id: 'B07UGJFQTFC',
  blocks: [
    {
      type: 'section',
      block_id: '1BCgy',
      text: {
        type: 'mrkdwn',
        text: '*James Blashill* created an issue in the <https://linear.app/flintorg/team/ENG/all|Engineering> team',
        verbatim: true,
      },
    },
  ],
  channel: 'C07UA0836EA',
} as ChannelMessageElement;
