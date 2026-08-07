import { generateSlackViewToken } from '@backend/slack/slack_view.entity';
import { ViewCallbackId } from '@backend/slack_interactions/interactions';
import { ModalView, ViewsOpenArguments } from '@slack/web-api';

export interface RenderModalOptions {
  title: string;
  submitText?: string;
  viewCallbackId?: ViewCallbackId;
  blocks: ViewsOpenArguments['view']['blocks'];
  metadata?: IModalMetadata;
  hideSubmit?: boolean;
}

export interface IModalMetadata {
  messageTimestamp?: string;
  channelId?: string;
}

export function renderModal({
  title,
  hideSubmit,
  submitText = 'Submit',
  viewCallbackId,
  blocks,
  metadata,
}: RenderModalOptions): ModalView {
  return {
    external_id: generateSlackViewToken(),
    callback_id: viewCallbackId,
    private_metadata: metadata ? JSON.stringify(metadata) : undefined,
    submit: hideSubmit
      ? undefined
      : {
          type: 'plain_text',
          text: submitText,
        },
    type: 'modal',
    title: {
      type: 'plain_text',
      text: title,
    },
    blocks,
  };
}
