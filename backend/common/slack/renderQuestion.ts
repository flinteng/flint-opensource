import { textBlock, textElement } from '@backend/slack/blocks';
import { QuestionType } from '@shared/QuestionType';
import {
  IMultipleChoiceQuestion,
  IQuestion,
  IRankQuestion,
  IRatingQuestion,
  RankingResponse,
  isMultipleChoiceQuestion,
  isOpenEndedQuestion,
  isQuestionLabel,
  isRankQuestion,
  isRatingQuestion,
} from '@shared/questions';
import { DisplayDirection } from '@shared/rating_scales';
import {
  InputBlock,
  PlainTextInput,
  PlainTextOption,
  RadioButtons,
  SectionBlock,
} from '@slack/types';
import { renderReceiverQuestionText } from '@web/questions/renderReceiverQuestionText';
import { reverse, sortBy, times } from 'lodash';

import { renderError } from './renderError';

export interface IResponseLike {
  text?: string;
  rating?: number;
  ranking?: RankingResponse;
}

export function renderQuestion(
  question: IQuestion,
  initialValue?: IResponseLike,
  receiverName?: string,
  error?: string,
): Array<InputBlock | SectionBlock> {
  if (isQuestionLabel(question)) {
    return [textBlock(question.text)];
  }
  if (isRankQuestion(question)) {
    return renderRankQuestion(question, initialValue.ranking, undefined, error);
  }
  if (
    !isOpenEndedQuestion(question) &&
    !isRatingQuestion(question) &&
    !isMultipleChoiceQuestion(question)
  ) {
    throw new Error('Unsupported question');
  }

  return [
    {
      block_id: question.token,
      type: 'input',
      dispatch_action: true,
      element: renderInputElement(question, initialValue),
      label: {
        type: 'plain_text',
        text: receiverName
          ? renderReceiverQuestionText(question, receiverName)
          : question.text,
        emoji: true,
      },
      optional: !question.required,
    },
  ];
}

export function renderRankQuestion(
  question: IRankQuestion,
  rankings?: RankingResponse,
  receiverName?: string,
  error?: string,
): Array<InputBlock | SectionBlock> {
  const blocks = [
    textBlock(
      receiverName
        ? renderReceiverQuestionText(question, receiverName)
        : question.text,
    ),
  ];
  if (error) {
    blocks.push(renderError(error));
  }

  blocks.push(...renderRankInputElements(question, rankings));

  return blocks;
}

function renderInputElement(question: IQuestion, initialValue: IResponseLike) {
  if (isOpenEndedQuestion(question)) {
    return renderInputQuestion(initialValue?.text);
  } else if (isRatingQuestion(question) || isMultipleChoiceQuestion(question)) {
    return renderRatingQuestion(question, initialValue?.rating);
  }
}

function renderInputQuestion(initialValue?: string): PlainTextInput {
  return {
    type: 'plain_text_input',
    multiline: true,
    action_id: 'input',
    dispatch_action_config: {
      trigger_actions_on: ['on_character_entered'],
    },
    initial_value: initialValue ?? undefined,
  };
}

function renderRatingQuestion(
  question: IRatingQuestion | IMultipleChoiceQuestion,
  initialValue?: number,
): RadioButtons {
  const includeValueInLabel =
    (question.includeValueInLabel ?? true) &&
    question.type !== QuestionType.MULTIPLE_CHOICE;
  let scale = sortBy(question.scale ?? [], 'value');
  if (question.displayDirection === DisplayDirection.DESCENDING) {
    scale = reverse(scale);
  }
  const options: PlainTextOption[] =
    scale.map((rating) => ({
      text: textElement(
        (includeValueInLabel ? rating.value + ' - ' : '') + rating.label,
      ),
      value: `${rating.value}`,
    })) ?? [];
  const initialOption = initialValue
    ? options.find((opt) => opt.value === `${initialValue}`)
    : undefined;

  return {
    type: 'radio_buttons',
    action_id: 'input',
    options,
    initial_option: initialOption,
  };
}

function renderRankInputElements(
  question: IRankQuestion,
  rankings?: RankingResponse,
): SectionBlock[] {
  const createRankOptionValue = (rank) => ({
    text: {
      type: 'plain_text',
      text: `${rank}`,
      emoji: true,
    },
    value: `${rank}`,
  });
  const optionValues = times(question.rankingOptions.length, (n) => n + 1).map(
    createRankOptionValue,
  );
  const blocks = [];
  for (const option of question.rankingOptions) {
    const blockId = `${question.token}:${option.token}`;
    blocks.push({
      block_id: blockId,
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: option.label,
      },
      accessory: {
        type: 'static_select',
        action_id: 'input',
        placeholder: {
          type: 'plain_text',
          text: 'Select a rank',
          emoji: true,
        },
        initial_option: rankings?.[option.token]
          ? optionValues[rankings[option.token] - 1]
          : undefined,
        options: optionValues,
      },
    });
  }

  return blocks;
}
