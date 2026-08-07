import { SetMetadata, applyDecorators } from '@nestjs/common';

import {
  ButtonAction,
  FlintMessageShortcut,
  ViewCallbackId,
} from './interactions';

export const SLACK_BLOCK_ACTION_ID = 'SLACK_BLOCK_ACTION_ID';
export const SLACK_BLOCK_VIEW_ID = 'SLACK_BLOCK_VIEW_ID';
export const SLACK_MESSAGE_SHORTCUT_NAME = 'SLACK_MESSAGE_SHORTCUT_NAME';
export const SLACK_VIEW_CALLBACK_ID = 'SLACK_VIEW_CALLBACK_ID';
export const SLACK_VIEW_CHANGE_CALLBACK_ID = 'SLACK_VIEW_CHANGE_CALLBACK_ID';

export function SlackButtonAction(actionId: ButtonAction): MethodDecorator {
  return applyDecorators(SetMetadata(SLACK_BLOCK_ACTION_ID, actionId));
}

export function SlackViewButtonAction(callbackId: ViewCallbackId) {
  return applyDecorators(SetMetadata(SLACK_BLOCK_VIEW_ID, callbackId));
}

export function SlackMessageShortcut(
  shortcutName: FlintMessageShortcut,
): MethodDecorator {
  return applyDecorators(
    SetMetadata(SLACK_MESSAGE_SHORTCUT_NAME, shortcutName),
  );
}

export function SlackViewSubmission(
  callbackId: ViewCallbackId,
): MethodDecorator {
  return applyDecorators(SetMetadata(SLACK_VIEW_CALLBACK_ID, callbackId));
}

export function SlackViewStateChange(
  callbackId: ViewCallbackId,
): MethodDecorator {
  return applyDecorators(
    SetMetadata(SLACK_VIEW_CHANGE_CALLBACK_ID, callbackId),
  );
}
