import { parseJiraTicketStateChanged } from './jira';
import { NameMapping } from './linear';
import { ChannelMessageElement } from './messages/ChannelMessageElement';
import { TicketState } from './tickets';

describe('JiraTicketParser', () => {
  it('finds changed tickets', async () => {
    const mapping: NameMapping = {
      'jay estrella': 'U01234',
    };
    const ticket = parseJiraTicketStateChanged(
      mapping,
      TICKET_TODO_TO_DONE_MESSAGE,
    );

    expect(ticket).toBeTruthy();
    expect(ticket.ticketId).toBe('KAN-2');
    expect(ticket.ticketName).toBe('Set up JIRA slack channel');
    expect(ticket.assigneeSlackId).toBe('U01234');
    expect(ticket.state).toBe(TicketState.DONE);
  });
});

const TICKET_TODO_TO_DONE_MESSAGE = {
  user: 'U0813E02HR8',
  type: 'message',
  ts: '1731693884.954699',
  bot_id: 'B080WRC30RL',
  app_id: 'A2RPP3NFR',
  text: '@jay transitioned KAN-2 Set up JIRA slack channel from To Do ⟶ Done',
  team: 'T04JRH9U17S',
  bot_profile: {
    id: 'B080WRC30RL',
    deleted: false,
    name: 'Jira Cloud',
    updated: 1731693192,
    app_id: 'A2RPP3NFR',
    icons: {
      image_36:
        'https://avatars.slack-edge.com/2018-11-30/493753869479_4b703f4119efe3d7d0ff_36.png',
      image_48:
        'https://avatars.slack-edge.com/2018-11-30/493753869479_4b703f4119efe3d7d0ff_48.png',
      image_72:
        'https://avatars.slack-edge.com/2018-11-30/493753869479_4b703f4119efe3d7d0ff_72.png',
    },
    team_id: 'T04JRH9U17S',
  },
  blocks: [
    {
      type: 'section',
      block_id: 'no:ih:10001::18155c60a37c11efacfce9725b1f279d',
      text: {
        type: 'mrkdwn',
        text: '*<slack://user?team=T04JRH9U17S&amp;id=U05HCEZ2MT8|@jay> transitioned a Task from `To Do` ⟶ `Done`*\n*<https://flint-eng-team.atlassian.net/browse/KAN-2?atlOrigin=eyJpIjoiMWU3NWQ4ZTRkM2VlNDdiZWFkOGM5OTU0NTJjMDEyYjYiLCJwIjoiamlyYS1zbGFjay1pbnQifQ|KAN-2 Set up JIRA slack channel>*\n• Add Jira slack app\n• Create a new channel\n• Set up slack integration (`/jira connect` )\n• Update Jira / Slack notification integration to send messages when assignee is updated, and when ticket state transitions to `Done`',
        verbatim: false,
      },
    },
    {
      type: 'context',
      block_id: ':cx:10001::18155c61a37c11efacfce9725b1f279d',
      elements: [
        {
          type: 'mrkdwn',
          text: 'Status: *Done*',
          verbatim: false,
        },
        {
          type: 'image',
          image_url:
            'https://product-integrations-cdn.atl-paas.net/jira-issuetype/task.png',
          alt_text: 'Task',
        },
        {
          type: 'mrkdwn',
          text: 'Type: *Task*',
          verbatim: false,
        },
        {
          type: 'image',
          image_url:
            'https://secure.gravatar.com/avatar/0fff1c7fbb8b4b0f3ad22beb5775cf3a?d=https%3A%2F%2Fproduct-integrations-cdn.atl-paas.net%2Ficons%2Funknown-user.png',
          alt_text: 'Jay Estrella',
        },
        {
          type: 'mrkdwn',
          text: 'Assignee: *Jay Estrella*',
          verbatim: false,
        },
        {
          type: 'image',
          image_url:
            'https://product-integrations-cdn.atl-paas.net/jira-priority/medium.png',
          alt_text: 'Medium',
        },
        {
          type: 'mrkdwn',
          text: 'Priority: *Medium*',
          verbatim: false,
        },
      ],
    },
    {
      type: 'actions',
      block_id: 'no:issueFooterActions:10001::18155c62a37c11efacfce9725b1f279d',
      elements: [
        {
          type: 'button',
          action_id:
            '{"issueId":"10001","instanceId":"e28b25ba-fc5b-3368-82d5-cb917330a729","projectId":"10000","action":"comment","nType":"ISSUE_TRANSITIONED","nPlace":"main"}',
          text: {
            type: 'plain_text',
            text: 'Comment',
            emoji: true,
          },
          value: 'comment',
        },
        {
          type: 'static_select',
          action_id:
            '{"issueId":"10001","instanceId":"e28b25ba-fc5b-3368-82d5-cb917330a729","projectId":"10000","nType":"ISSUE_TRANSITIONED","nPlace":"menu","actor":"U05HCEZ2MT8"}',
          placeholder: {
            type: 'plain_text',
            text: 'More actions...',
            emoji: true,
          },
          options: [
            {
              text: {
                type: 'plain_text',
                text: 'Watch',
                emoji: true,
              },
              value: 'watch',
            },
            {
              text: {
                type: 'plain_text',
                text: 'Assign',
                emoji: true,
              },
              value: 'assign',
            },
            {
              text: {
                type: 'plain_text',
                text: 'Transition',
                emoji: true,
              },
              value: 'transition',
            },
            {
              text: {
                type: 'plain_text',
                text: 'Why am I seeing this?',
                emoji: true,
              },
              value: 'why',
            },
            {
              text: {
                type: 'plain_text',
                text: ':tada: Give kudos',
                emoji: true,
              },
              value: 'kudos',
            },
          ],
        },
      ],
    },
  ],
  channel: 'C0813BM4ZPD',
} as ChannelMessageElement;
