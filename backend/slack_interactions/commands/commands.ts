import { SetMetadata, applyDecorators } from '@nestjs/common';
import { IUser } from '@shared/types';

import { OpenModalFunc } from '../InteractionsHandler';

export const SLACK_COMMAND_NAME = 'SLACK_COMMAND_NAME';

export interface SlackCommandOptions {
  name: SlackCommandName;
  helpText: string;
}

export function SlackCommand(
  name: SlackCommandName,
  options?: Omit<SlackCommandOptions, 'name'>,
): MethodDecorator {
  return applyDecorators(
    SetMetadata(SLACK_COMMAND_NAME, { ...(options ?? {}), name }),
  );
}

export interface ISlackCommand {
  command: string;
  text: string;
}

export interface SlackCommandDetails {
  command: ISlackCommand;
  user: IUser;
  openModal: OpenModalFunc;
}

export type SlackCommandHandler = (
  details: SlackCommandDetails,
) => Promise<void>;

export enum SlackCommandName {
  JOURNAL = 'journal',
}

export function isSlackCommandName(
  subcommand: string,
): subcommand is SlackCommandName {
  return Object.values(SlackCommandName).some((v) => v === subcommand);
}

export interface CommandRequest {
  command: string;
  text: string;
  response_url: string;
  trigger_id: string;
  user_id: string;
  channel_id: string;
  api_app_id: string;
  team_id: string;
  enterprise_id?: string;
}
