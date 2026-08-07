import { markdownToRichTextBlock } from '@backend/common/slack/markdownToRichTextBlock';
import {
  RenderModalOptions,
  renderModal,
} from '@backend/common/slack/renderModal';
import { renderQuestion } from '@backend/common/slack/renderQuestion';
import { richTextBlockToMarkdown } from '@backend/common/slack/richTextBlockToMarkdown';
import { ButtonAction } from '@backend/slack_interactions/interactions';
import { exhaustiveCheck } from '@shared/exhaustiveCheck';
import { IQuestion } from '@shared/questions';
import {
  Action,
  ActionsBlock,
  Button,
  Checkboxes,
  ConfirmationDialog,
  ContextBlock,
  DividerBlock,
  HeaderBlock,
  ImageElement,
  InputBlock,
  KnownBlock,
  MrkdwnElement,
  MrkdwnOption,
  MultiUsersSelect,
  PlainTextElement,
  RichTextBlock,
  SectionBlock,
  UsersSelect,
} from '@slack/types';

interface TextWithButtonOptions {
  text: string;
  url: string;
  buttonLabel?: string;
  extraAction?: ActionsBlock['elements'][number];
}
export const createTextWithLinkBlocks = (
  options: TextWithButtonOptions,
): KnownBlock[] => {
  const elements: ActionsBlock['elements'] = [
    {
      type: 'button',
      text: {
        type: 'plain_text',
        text: options.buttonLabel ?? 'View in Flint',
        emoji: true,
      },
      url: encodeURI(options.url),
    },
  ];
  if (options.extraAction) {
    elements.push(options.extraAction);
  }
  return [
    textBlock(options.text),
    {
      type: 'actions',
      elements,
    },
  ];
};

export interface IInputBlockOptions<BlockIdType extends string> {
  blockId: BlockIdType;
  label: string;
  required?: boolean;
}

export const inputBlock = <BlockIdType extends string>(
  element: InputBlock['element'],
  { blockId, label, required = true }: IInputBlockOptions<BlockIdType>,
): InputBlock => {
  return {
    block_id: blockId,
    type: 'input',
    element,
    label: {
      type: 'plain_text',
      text: label,
      emoji: true,
    },
    optional: !required,
  };
};

export const actionsBlock = (
  elements: ActionsBlock['elements'],
  blockId?: string,
): ActionsBlock => ({
  type: 'actions',
  elements,
  block_id: blockId,
});

export const textElement = (text: string): PlainTextElement => ({
  type: 'plain_text',
  text,
  emoji: true,
});

export const imageElement = (imageUrl: string): ImageElement => ({
  type: 'image',
  image_url: imageUrl,
  alt_text: '',
});

export const textBlock = (
  text: string,
  accessory?: SectionBlock['accessory'],
): SectionBlock => ({
  type: 'section',
  text: textElement(text),
  accessory,
});

export const mrkdwnContextBlock = (markdown: string): ContextBlock => ({
  type: 'context',
  elements: [
    {
      type: 'mrkdwn',
      text: markdown,
    },
  ],
});

export const markdownBlock = (
  markdown: string,
  accessory?: SectionBlock['accessory'],
): SectionBlock => ({
  type: 'section',
  text: {
    type: 'mrkdwn',
    text: markdown,
  },
  accessory,
});

export const headerBlock = (text: string): HeaderBlock => ({
  type: 'header',
  text: {
    type: 'plain_text',
    text,
  },
});

export const linkButton = (
  url: string,
  buttonLabel = 'View in Flint',
  style?: Button['style'],
): Button => ({
  type: 'button',
  text: {
    type: 'plain_text',
    text: buttonLabel,
    emoji: true,
  },
  style,
  url: encodeURI(url),
});

export const flintAppButton = (path: string, label: string) =>
  linkButton(`${process.env.FLINT_WEB_URL}${path}`, label);

export const actionButton = (
  id: ButtonAction,
  text: string,
  value?: string,
  style: Button['style'] | 'normal' = 'primary',
  confirm?: ConfirmationDialog,
): Button => ({
  type: 'button',
  text: {
    type: 'plain_text',
    text,
    emoji: true,
  },
  style: style === 'normal' ? undefined : style,
  action_id: id,
  value,
  confirm,
});

export interface ICheckboxOption {
  label: string;
  value: string;
}

export const checkboxesActionBlock = (
  blockId: string,
  actionId: string,
  options: ICheckboxOption[],
): ActionsBlock => {
  return actionsBlock([checkboxesElement({ actionId, options })], blockId);
};

export interface IInputCheckboxesBlockOptions<
  BlockIdType extends string = string,
> {
  blockId: BlockIdType;
  actionId: string;
  label: string;
  initialValues?: string[];
  required?: boolean;
  notifyChanges?: boolean;
  options: ICheckboxOption[];
}

export const inputCheckboxesBlock = ({
  blockId,
  label,
  initialValues,
  required,
  actionId,
  options,
  notifyChanges = false,
}: IInputCheckboxesBlockOptions): InputBlock => ({
  type: 'input',
  dispatch_action: notifyChanges,
  block_id: blockId,
  label: {
    type: 'plain_text',
    text: label,
    emoji: true,
  },
  element: checkboxesElement({ initialValues, actionId, options }),
  optional: !required,
});

export const checkboxesElement = ({
  initialValues,
  actionId,
  options,
}: {
  initialValues?: string[];
  actionId: string;
  options: ICheckboxOption[];
}): Checkboxes => {
  const slackOptions: MrkdwnOption[] = options.map((option) => ({
    text: {
      type: 'mrkdwn',
      text: option.label,
    },
    value: option.value,
  }));

  const initialOptions = initialValues
    ? slackOptions.filter((o) => initialValues.includes(o.value))
    : undefined;
  return {
    type: 'checkboxes',
    action_id: actionId,
    options: slackOptions,
    initial_options:
      initialOptions && initialOptions.length > 0 ? initialOptions : undefined,
  };
};

export const dividerBlock = (): DividerBlock => ({
  type: 'divider',
});

export interface IInputTextBlockOptions<BlockIdType extends string = string> {
  blockId: BlockIdType;
  label: string;
  initialValue?: string;
  required?: boolean;
  notifyChanges?: boolean;
  multiline?: boolean;
}

export const inputTextBlock = ({
  blockId,
  initialValue,
  label,
  required = true,
  notifyChanges = false,
  multiline = false,
}: IInputTextBlockOptions): InputBlock => {
  return {
    block_id: blockId,
    type: 'input',
    dispatch_action: notifyChanges,
    element: {
      type: 'plain_text_input',
      multiline,
      action_id: 'input',
      dispatch_action_config: {
        trigger_actions_on: ['on_character_entered'],
      },
      initial_value: initialValue,
    },
    label: {
      type: 'plain_text',
      text: label,
      emoji: true,
    },
    optional: !required,
  };
};

export interface IInputDateBlockOptions<BlockIdType> {
  blockId: BlockIdType;
  label: string;
  initialDate?: string;
  required?: boolean;
}

export const inputDateBlock = <BlockIdType extends string>({
  blockId,
  initialDate,
  label,
  required = true,
}: IInputDateBlockOptions<BlockIdType>): InputBlock => {
  return {
    block_id: blockId,
    type: 'input',
    element: {
      action_id: 'input',
      type: 'datepicker',
      placeholder: {
        type: 'plain_text',
        text: 'Select a date',
        emoji: true,
      },
      initial_date: initialDate,
    },
    optional: !required,
    label: {
      type: 'plain_text',
      text: label,
      emoji: true,
    },
  };
};

export interface IInputRichTextBlockOptions<
  BlockIdType extends string = string,
> {
  blockId: BlockIdType;
  label: string;
  initialRichText?: RichTextBlock;
  required?: boolean;
}

export const inputRichTextBlock = <BlockIdType extends string>({
  blockId,
  initialRichText,
  label,
  required = true,
}: IInputRichTextBlockOptions<BlockIdType>): InputBlock => {
  return {
    block_id: blockId,
    type: 'input',
    element: {
      action_id: 'input',
      type: 'rich_text_input',
      initial_value: initialRichText,
    },
    optional: !required,
    label: {
      type: 'plain_text',
      text: label,
      emoji: true,
    },
  };
};

export interface ISelectUsersBlockOptions<BlockIdType extends string>
  extends IInputBlockOptions<BlockIdType> {
  initialUsers?: string[];
  placeholder?: string;
}

export const selectUsersBlock = <BlockIdType extends string>({
  initialUsers,
  placeholder,
  ...inputBlockOptions
}: ISelectUsersBlockOptions<BlockIdType>): InputBlock => {
  const element: MultiUsersSelect = {
    action_id: 'input',
    type: 'multi_users_select',
    placeholder: {
      type: 'plain_text',
      text: placeholder ?? 'Select users',
      emoji: true,
    },
    initial_users: initialUsers,
  };

  return inputBlock(element, inputBlockOptions);
};

export interface ISelectUserBlockOptions<BlockIdType extends string>
  extends IInputBlockOptions<BlockIdType> {
  initialUser?: string;
}

export const selectUserBlock = <BlockIdType extends string>({
  initialUser,
  ...inputBlockOptions
}: ISelectUserBlockOptions<BlockIdType>): InputBlock => {
  const element: UsersSelect = {
    action_id: 'input',
    type: 'users_select',
    placeholder: {
      type: 'plain_text',
      text: 'Select user',
      emoji: true,
    },
    initial_user: initialUser,
  };

  return inputBlock(element, inputBlockOptions);
};

export interface IQuestionBlockOptions {
  question: IQuestion;
  initialText?: string;
  initialRating?: number;
}

export class BlockBuilder<BlockIdType extends string> {
  private modalOptions?: Omit<RenderModalOptions, 'blocks'>;
  private blocks: KnownBlock[] = [];

  modal(modalOptions: Omit<RenderModalOptions, 'blocks'>) {
    this.modalOptions = modalOptions;
    return this;
  }

  concat(blocks: KnownBlock[]) {
    this.blocks = this.blocks.concat(blocks);
    return this;
  }

  textContext(markdown: string) {
    this.blocks.push(mrkdwnContextBlock(markdown));
    return this;
  }

  context(elements: Array<ImageElement | PlainTextElement | MrkdwnElement>) {
    this.blocks.push({
      type: 'context',
      elements,
    });
    return this;
  }

  text(text: string, accessory?: SectionBlock['accessory']) {
    this.blocks.push(textBlock(text, accessory));
    return this;
  }

  header(text: string) {
    this.blocks.push(headerBlock(text));
    return this;
  }

  mrkdwn(markdown: string, accessory?: SectionBlock['accessory']) {
    this.blocks.push(markdownBlock(markdown, accessory));
    return this;
  }

  actions(elements: ActionsBlock['elements']) {
    this.blocks.push(actionsBlock(elements));
    return this;
  }

  divider() {
    this.blocks.push(dividerBlock());
    return this;
  }

  list(listItems: string[]) {
    const markdown = listItems.map((item) => `- ${item}`).join('\n');
    this.blocks.push(markdownToRichTextBlock(markdown));
    return this;
  }

  checkboxes(
    blockId: BlockIdType,
    actionId: string,
    options: ICheckboxOption[],
  ) {
    this.blocks.push(checkboxesActionBlock(blockId, actionId, options));
    return this;
  }

  inputCheckboxes(options: IInputCheckboxesBlockOptions<BlockIdType>) {
    this.blocks.push(inputCheckboxesBlock(options));
    return this;
  }

  inputText(options: IInputTextBlockOptions<BlockIdType>) {
    this.blocks.push(inputTextBlock(options));
    return this;
  }

  inputDate(options: IInputDateBlockOptions<BlockIdType>) {
    this.blocks.push(inputDateBlock(options));
    return this;
  }

  inputRichText(options: IInputRichTextBlockOptions<BlockIdType>) {
    this.blocks.push(inputRichTextBlock(options));
    return this;
  }

  selectUser(options: ISelectUserBlockOptions<BlockIdType>) {
    this.blocks.push(selectUserBlock(options));
    return this;
  }

  selectUsers(options: ISelectUsersBlockOptions<BlockIdType>) {
    this.blocks.push(selectUsersBlock(options));
    return this;
  }

  question(options: IQuestionBlockOptions) {
    const initialValue = {
      text: options.initialText,
      rating: options.initialRating,
    };

    this.blocks.push(...renderQuestion(options.question, initialValue));
    return this;
  }

  getModal() {
    if (!this.modalOptions) {
      throw new Error('modal() must be called prior to calling getModal()');
    }

    let { title } = this.modalOptions;
    if (title.length > 24) {
      title = `${title.slice(0, 21)}...`;
    }

    return renderModal({
      ...this.modalOptions,
      title,
      blocks: this.getBlocks(),
    });
  }

  getBlocks() {
    return this.blocks;
  }
}

export function stateValues<T>(state: Record<string, any>): T {
  const properties = Object.keys(state);
  const values = {} as Record<keyof T, any>;
  for (const property of properties) {
    const input = state[property].input;
    if (input.rich_text_value) {
      values[property] = richTextBlockToMarkdown(input.rich_text_value);
    } else if (input.selected_options) {
      values[property] = input.selected_options.map((option) => option.value);
    } else {
      values[property] =
        input.value ??
        input.selected_date ??
        input.selected_users ??
        input.selected_user ??
        input.selected_option?.value ??
        null;
    }
  }

  return values;
}

export const extractTextFromBlocks = (blocks: KnownBlock[]) => {
  const blockWithText: SectionBlock | HeaderBlock =
    (blocks.find(
      (block) => block.type === 'section' && block.text?.text?.length > 1,
    ) as any) ??
    (blocks.find(
      (block) => block.type === 'header' && block.text.text.length > 0,
    ) as any);
  return blockWithText.text.text;
};

export const blockChildren = (block: KnownBlock): [KnownBlock[], Action[]] => {
  switch (block.type) {
    case 'image':
      return [[], []];
    case 'context':
      return [[], []];
    case 'actions':
      return [[], block.elements];
    case 'divider':
      return [[], []];
    case 'section': {
      const blocks = isKnownBlock(block.accessory) ? [block.accessory] : [];
      const actions = isAction(block.accessory) ? [block.accessory] : [];
      return [blocks, actions];
    }
    case 'file':
      return [[], []];
    case 'header':
      return [[], []];
    case 'input':
      return [[], [block.element]];
    case 'video':
      return [[], []];
    case 'rich_text':
      // TODO check with @jay what they expect here
      // Slack types where upgraded and this is needed for build to succeed
      return [[], []];
  }
  exhaustiveCheck(block);
};

export function isKnownBlock(block: any): block is KnownBlock {
  return block && 'block_id' in block;
}

export function isAction(action: any): action is Action {
  return action && 'action_id' in action;
}

export function isButton(action: Action): action is Button {
  return action && action.type === 'button';
}
