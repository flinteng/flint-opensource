/* eslint-disable @typescript-eslint/ban-types */
import { getMetadata } from '@backend/common/getMetadata';
import { IModalMetadata } from '@backend/common/slack/renderModal';
import { SlackAccessService } from '@backend/slack/slack_access.service';
import { MessageShortcut } from '@backend/slack/types';
import { UsersService } from '@backend/users/users.service';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { DiscoveryService, MetadataScanner, Reflector } from '@nestjs/core';
import { InstanceWrapper } from '@nestjs/core/injector/instance-wrapper';
import { QuestionToken } from '@shared/questions';
import { IUser } from '@shared/types';
import {
  Block,
  Button,
  ChatPostMessageResponse,
  ChatUpdateResponse,
  KnownBlock,
  ModalView,
  RadioButtons,
  ViewsOpenResponse,
  WebClient,
} from '@slack/web-api';

import {
  SLACK_BLOCK_ACTION_ID,
  SLACK_BLOCK_VIEW_ID,
  SLACK_MESSAGE_SHORTCUT_NAME,
  SLACK_VIEW_CALLBACK_ID,
  SLACK_VIEW_CHANGE_CALLBACK_ID,
} from './decorators';
import {
  BlockActionsInteraction,
  ButtonAction,
  FlintMessageShortcut,
  KnownInteraction,
  ViewCallbackId,
  ViewSubmission,
  isBlockAction,
  isMessageShortcut,
  isViewSubmission,
} from './interactions';

export type UpdateMessageFunc = (
  blocks: Array<Block | KnownBlock>,
) => Promise<ChatUpdateResponse>;

export type SendMessageFunc = (
  blocks: Array<Block | KnownBlock>,
  text: string,
) => Promise<ChatPostMessageResponse>;

export type OpenModalFunc = <T extends IModalMetadata>(
  modalView: ModalView,
  metadata?: T,
) => Promise<ViewsOpenResponse>;

export interface ViewSubmissionDetails<
  MetadataType extends IModalMetadata = any,
> {
  state: Record<string, any>;
  user: IUser;
  metadata: MetadataType;
  slackClient: WebClient;
  updateMessage: UpdateMessageFunc;
  sendMessage: SendMessageFunc;
}
export interface PlainTextInputAction {
  type: 'plain_text_input';
  block_id: QuestionToken;
  action_id: string;
  value: string;
  action_ts: string;
}
export interface StaticSelectChangeAction {
  type: 'static_select';
  block_id: QuestionToken;
  action_id: string;
  selected_option: {
    text: {
      type: string;
      text: string;
      emoji: boolean;
    };
    value: string;
  };
  initial_option: {
    text: {
      type: string;
      text: string;
      emoji: boolean;
    };
    value: string;
  };
  action_ts: string;
}

export interface RadioButtonAction extends RadioButtons {
  block_id: QuestionToken;
  selected_option: {
    text: {
      type: string;
      text: string;
      emoji: boolean;
    };
    value: string;
  };
}

export type InputAction =
  | PlainTextInputAction
  | StaticSelectChangeAction
  | RadioButtonAction;

export type ViewResponseAction =
  | ViewErrorsResponseAction
  | ViewUpdateResponseAction
  | undefined;
export interface ViewErrorsResponseAction {
  response_action: 'errors';
  errors: Record<string, string>;
}
export interface ViewUpdateResponseAction {
  response_action: 'update';
  view: ModalView;
}

export const errorResponse = (
  errors: Record<string, string>,
): ViewErrorsResponseAction => ({
  response_action: 'errors',
  errors,
});

interface HandleViewSubmissionResult {
  handled: boolean;
  response?: ViewResponseAction;
}

export interface ViewChangeDetails<MetadataType extends IModalMetadata = any> {
  state: Record<string, any>;
  user: IUser;
  metadata: MetadataType;
  change: InputAction;
  slackClient: WebClient;
}

export interface ButtonActionDetails<
  TValue = any,
  MetadataType extends IModalMetadata = any,
> {
  actionValue?: TValue;
  state: Record<string, any>;
  user: IUser;
  slackClient: WebClient;
  updateMessage: UpdateMessageFunc;
  modalMetadata: MetadataType;
  openModal: OpenModalFunc;
  updateModal: <T extends IModalMetadata>(
    modalView: ModalView,
    metadata?: T,
  ) => Promise<void>;
}

export interface MessageShortcutDetails {
  interaction: MessageShortcut;
  user: IUser;
  slackClient: WebClient;
  openModal: OpenModalFunc;
}

type ButtonActionHandler = (details: ButtonActionDetails) => Promise<void>;
type MessageShortcutHandler = (
  details: MessageShortcutDetails,
) => Promise<void>;
type ViewSubmissionHandler = (
  viewSubmission: ViewSubmissionDetails,
) => Promise<ViewResponseAction>;
type ViewChangeHandler = (viewSubmission: ViewChangeDetails) => Promise<void>;

export interface HandleResult {
  handled: boolean;
  response?: any;
}

@Injectable()
export class InteractionsHandler implements OnModuleInit {
  private readonly logger = new Logger(InteractionsHandler.name);
  private readonly buttonActionHandlers = new Map<
    ButtonAction,
    ButtonActionHandler
  >();

  private readonly viewButtonActionHandlers = new Map<
    ViewCallbackId,
    ButtonActionHandler
  >();

  private readonly messageShortcutHandlers = new Map<
    FlintMessageShortcut,
    MessageShortcutHandler
  >();

  private readonly viewSubmissionHandlers = new Map<
    ViewCallbackId,
    ViewSubmissionHandler
  >();

  private readonly viewChangeHandlers = new Map<
    ViewCallbackId,
    ViewChangeHandler
  >();

  constructor(
    private readonly discoveryService: DiscoveryService,
    private readonly metadataScanner: MetadataScanner,
    private readonly reflector: Reflector,
    private readonly usersService: UsersService,
    private readonly slackAccessService: SlackAccessService,
  ) {}

  async onModuleInit() {
    this.explore();
  }

  async handle(interaction: KnownInteraction): Promise<HandleResult> {
    if (isMessageShortcut(interaction)) {
      const handled = await this.handleMessageShortcut(interaction);
      return { handled };
    } else if (isBlockAction(interaction)) {
      const action = interaction.actions[0];
      if (action.type === 'button') {
        return { handled: await this.handleButtonClick(interaction) };
      } else if (action.type === 'plain_text_input') {
        return {
          handled: await this.handleViewChange(action, interaction),
        };
      } else if (action.type === 'static_select') {
        return {
          handled: await this.handleViewChange(action, interaction),
        };
      } else if (action.type === 'radio_buttons') {
        return {
          handled: await this.handleViewChange(action, interaction),
        };
      }
      this.logger.warn(`No block action handler for: ${(action as any).type}`);
      return { handled: false };
    } else if (isViewSubmission(interaction)) {
      return await this.handleViewSubmission(interaction);
    }

    this.logger.warn(`No interaction handler for: ${interaction.type}`);
    return { handled: false };
  }

  private async handleMessageShortcut(interaction: MessageShortcut) {
    const shortcutName: FlintMessageShortcut = interaction.callback_id as any;
    const handler = this.messageShortcutHandlers.get(shortcutName);
    if (handler) {
      const { slackClient, openModal, user } =
        await this.getCommonInteractionDetails(interaction);
      handler({ interaction, slackClient, user, openModal });
      return true;
    } else {
      this.logger.warn(`No message shortcut handler for: ${shortcutName}`);
      return false;
    }
  }

  private async getCommonInteractionDetails(interaction: KnownInteraction) {
    const slackClient = await this.slackAccessService.getSlackClientByTeam(
      interaction.user.team_id,
    );
    const user = await this.usersService.findOne({
      where: {
        slackId: interaction.user.id,
      },
    });
    const baseMetadata: IModalMetadata = {
      messageTimestamp: (interaction as any).container?.message_ts,
      channelId: (interaction as any).container?.channel_id,
    };
    const openModal = async (
      view: ModalView,
      metadata: IModalMetadata = {},
    ) => {
      if (!view.private_metadata) {
        view.private_metadata = JSON.stringify({
          ...baseMetadata,
          ...metadata,
        });
      }

      return await slackClient.views.open({
        trigger_id: interaction.trigger_id,
        view,
      });
    };
    const updateMessage = baseMetadata.messageTimestamp
      ? async (blocks: Array<Block | KnownBlock>) => {
          return await slackClient.chat.update({
            ts: baseMetadata.messageTimestamp,
            channel: baseMetadata.channelId,
            blocks,
          });
        }
      : null;

    return { slackClient, user, baseMetadata, openModal, updateMessage };
  }

  private async handleButtonClick(interaction: BlockActionsInteraction) {
    const button: Button = interaction.actions?.find(
      (action) => action.type === 'button',
    ) as any;
    const handler = interaction.view
      ? this.viewButtonActionHandlers.get(
          interaction.view.callback_id as ViewCallbackId,
        )
      : this.buttonActionHandlers.get(button.action_id as ButtonAction);
    if (handler) {
      const { openModal, user, slackClient, updateMessage, baseMetadata } =
        await this.getCommonInteractionDetails(interaction);

      const updateModal = async (
        view: ModalView,
        newMetadata: IModalMetadata = {},
      ) => {
        if (!view.private_metadata) {
          view.private_metadata = JSON.stringify({
            ...metadata,
            ...newMetadata,
          });
        }

        await slackClient.views.update({
          external_id: interaction.view.external_id,
          view,
        });
      };

      const metadata = interaction?.view?.private_metadata
        ? JSON.parse(interaction.view.private_metadata)
        : undefined;
      const buttonActionDetails: ButtonActionDetails = {
        openModal,
        updateModal,
        slackClient,
        updateMessage,
        user,
        actionValue: button.value,
        modalMetadata: metadata ?? baseMetadata,
        state: interaction.view?.state?.values ?? {},
      };

      handler(buttonActionDetails);
      return true;
    } else {
      this.logger.warn(
        `No button block action handler for: ${button.action_id}`,
      );
      return false;
    }
  }

  private async handleViewChange(
    change: InputAction,
    interaction: BlockActionsInteraction,
  ) {
    const viewCallbackId: ViewCallbackId = interaction.view.callback_id as any;
    const handler = this.viewChangeHandlers.get(viewCallbackId);
    if (!handler) {
      this.logger.warn(`No view change handler for: ${viewCallbackId}`);
      return false;
    }
    const metadata = interaction.view.private_metadata
      ? JSON.parse(interaction.view.private_metadata)
      : undefined;
    const slackClient = await this.slackAccessService.getSlackClientByTeam(
      interaction.user.team_id,
    );
    const user = await this.usersService.findOne({
      where: {
        slackId: interaction.user.id,
      },
    });
    if (!user) {
      this.logger.warn(
        `Cannot find user ${interaction.user.id} associated with view change of: ${viewCallbackId}`,
      );
      return false;
    }

    handler({
      state: interaction.view.state.values,
      user,
      metadata,
      change,
      slackClient,
    });
    return true;
  }

  private async handleViewSubmission(
    interaction: ViewSubmission,
  ): Promise<HandleViewSubmissionResult> {
    const viewCallbackId: ViewCallbackId = interaction.view.callback_id as any;
    const handler = this.viewSubmissionHandlers.get(viewCallbackId);
    if (!handler) {
      this.logger.warn(`No view submission handler for: ${viewCallbackId}`);
      return { handled: false };
    }
    const metadata = interaction.view.private_metadata
      ? JSON.parse(interaction.view.private_metadata)
      : undefined;
    const slackClient = await this.slackAccessService.getSlackClientByTeam(
      interaction.user.team_id,
    );
    const updateMessage: UpdateMessageFunc = async (
      blocks: Array<Block | KnownBlock>,
    ) => {
      if (!metadata) {
        throw new Error(
          'Cannot update slack mesage - invalid private_metadata on interaction',
        );
      }
      return await slackClient.chat.update({
        ts: metadata.messageTimestamp,
        channel: metadata.channelId,
        blocks,
      });
    };
    const sendMessage: SendMessageFunc = async (
      blocks: Array<Block | KnownBlock>,
      text: string,
    ) => {
      return await slackClient.chat.postMessage({
        channel: user.slackId,
        blocks,
        text,
      });
    };
    const user = await this.usersService.findOne({
      where: {
        slackId: interaction.user.id,
      },
    });
    if (!user) {
      this.logger.warn(
        `Cannot find user ${interaction.user.id} view submission of: ${viewCallbackId}`,
      );
      return { handled: false };
    }

    const response = await handler({
      state: interaction.view.state.values,
      user,
      metadata,
      slackClient,
      updateMessage,
      sendMessage,
    });
    return { handled: true, response };
  }

  private explore() {
    const instanceWrappers: InstanceWrapper[] = [
      ...this.discoveryService.getControllers(),
      ...this.discoveryService.getProviders(),
    ];
    instanceWrappers.forEach((wrapper: InstanceWrapper) => {
      const { instance, name } = wrapper;

      if (!instance || !Object.getPrototypeOf(instance)) {
        return;
      }

      this.metadataScanner.scanFromPrototype(
        instance,
        Object.getPrototypeOf(instance),
        (methodName: string) => {
          // do not support non-static providers
          if (!wrapper.isDependencyTreeStatic()) {
            return;
          }
          this.mapHandlerIfNeeded(name, instance, methodName);
        },
      );
    });
  }

  private mapHandlerIfNeeded(
    instanceName: string,
    instance: Record<string, () => Promise<void>>,
    methodName: string,
  ) {
    const methodRef = instance[methodName];
    const handler = (...args: unknown[]) => methodRef.call(instance, ...args);
    const {
      actionId,
      blockViewId,
      shortcutName,
      viewCallbackId,
      viewChangeCallbackId,
    } = this.getHandlerOptions(methodRef);
    if (actionId) {
      this.logger.log(
        `Mapping block action handler: ${actionId} => ${instanceName}.${methodName}()`,
      );
      this.buttonActionHandlers.set(actionId, handler);
    } else if (blockViewId) {
      this.logger.log(
        `Mapping block action handler: view ${blockViewId} => ${instanceName}.${methodName}`,
      );
      this.viewButtonActionHandlers.set(blockViewId, handler);
    } else if (shortcutName) {
      this.logger.log(
        `Mapping message shortcut handler: ${shortcutName} => ${instanceName}.${methodName}()`,
      );
      this.messageShortcutHandlers.set(shortcutName, handler);
    } else if (viewCallbackId) {
      this.logger.log(
        `Mapping view submission handler: ${viewCallbackId} => ${instanceName}.${methodName}()`,
      );
      this.viewSubmissionHandlers.set(viewCallbackId, handler);
    } else if (viewChangeCallbackId) {
      this.logger.log(
        `Mapping view change handler: ${viewChangeCallbackId} => ${instanceName}.${methodName}()`,
      );
      this.viewChangeHandlers.set(viewChangeCallbackId, handler);
    }
  }

  private getHandlerOptions(methodRef: Function): {
    actionId: ButtonAction;
    blockViewId: ViewCallbackId;
    shortcutName: FlintMessageShortcut;
    viewCallbackId: ViewCallbackId;
    viewChangeCallbackId: ViewCallbackId;
  } {
    return {
      actionId: getMetadata(this.reflector, SLACK_BLOCK_ACTION_ID, methodRef),
      blockViewId: getMetadata(this.reflector, SLACK_BLOCK_VIEW_ID, methodRef),
      shortcutName: getMetadata(
        this.reflector,
        SLACK_MESSAGE_SHORTCUT_NAME,
        methodRef,
      ),
      viewCallbackId: getMetadata(
        this.reflector,
        SLACK_VIEW_CALLBACK_ID,
        methodRef,
      ),
      viewChangeCallbackId: getMetadata(
        this.reflector,
        SLACK_VIEW_CHANGE_CALLBACK_ID,
        methodRef,
      ),
    };
  }
}
