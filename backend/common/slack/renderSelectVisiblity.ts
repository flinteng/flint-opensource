import { FeedbackVisibility } from '@shared/types';
import { ActionsBlock, StaticSelect } from '@slack/types';

export const renderSelectVisiblity = (
  blockId: string,
  userName: string,
  initialValue = FeedbackVisibility.RECEIVER_MANAGER,
) => {
  const options: StaticSelect['options'] = [
    {
      text: {
        type: 'plain_text',
        text: `Visible to ${userName} and their manager`,
        emoji: true,
      },
      value: FeedbackVisibility.RECEIVER_MANAGER,
    },
    {
      text: {
        type: 'plain_text',
        text: 'Visible to manager only',
        emoji: true,
      },
      value: FeedbackVisibility.MANAGER_ONLY,
    },
    {
      text: {
        type: 'plain_text',
        text: `Visible to ${userName} only`,
        emoji: true,
      },
      value: FeedbackVisibility.RECEIVER_ONLY,
    },
  ];
  const initialOption = options.find((option) => option.value === initialValue);
  const staticSelect: StaticSelect = {
    type: 'static_select',
    initial_option: initialOption,
    options,
    action_id: 'input',
  };

  const block: ActionsBlock = {
    block_id: blockId,

    type: 'actions',
    elements: [staticSelect],
  };
  return block;
};
