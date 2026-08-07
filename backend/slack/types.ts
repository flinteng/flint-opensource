import { InteractionContainer } from '@backend/slack_interactions/interactions';

export interface MessageShortcut {
  type: 'message_action';
  callback_id: string;
  trigger_id: string;
  message_ts: string;
  response_url: string;
  container: InteractionContainer;
  message: {
    type: 'message';
    user?: string;
    ts: string;
    text?: string;
    bot_id?: string;
    bot_profile: {
      id: string;
      deleted: boolean;
      name: string;
      updated: number;
      app_id: string;
      icons: {
        image_36: string;
        image_48: string;
        image_72: string;
      };
      team_id: string;
    };
    attachments: [
      {
        id: number;
        footer_icon: string;
        color: string;
        fallback: string;
        text: string;
        pretext: string;
        footer: string;
        mrkdwn_in: string[];
      },
    ];
    reply_users: string[];
    root: {
      bot_profile: {
        id: string;
        deleted: boolean;
        name: string;
        updated: number;
        app_id: string;
        icons: {
          image_36: string;
          image_48: string;
          image_72: string;
        };
        team_id: string;
      };
    };
  };
  user: {
    id: string;
    name: string;
    team_id: string;
    username: string;
  };
  channel: {
    id: string;
    name: string;
  };
  team: {
    id: string;
    domain: string;
    enterprise_id?: string;
    enterprise_name?: string;
  } | null;
  token: string;
  action_ts: string;
  is_enterprise_install?: boolean;
  enterprise?: {
    id: string;
    name: string;
  };
}
