import { getMetadata } from '@backend/common/getMetadata';
import { IModalMetadata } from '@backend/common/slack/renderModal';
import { SlackAccessService } from '@backend/slack/slack_access.service';
import { UsersService } from '@backend/users/users.service';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { DiscoveryService, MetadataScanner, Reflector } from '@nestjs/core';
import { InstanceWrapper } from '@nestjs/core/injector/instance-wrapper';
import { ModalView } from '@slack/types';

import {
  CommandRequest,
  SLACK_COMMAND_NAME,
  SlackCommandDetails,
  SlackCommandHandler,
  SlackCommandName,
  SlackCommandOptions,
  isSlackCommandName,
} from './commands';

@Injectable()
export class CommandHandler implements OnModuleInit {
  private readonly logger = new Logger(CommandHandler.name);
  private readonly handlers = new Map<SlackCommandName, SlackCommandHandler>();
  private readonly commands = new Map<SlackCommandName, SlackCommandOptions>();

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

  private get baseCommand() {
    return process.env.SLACK_BASE_COMMAND;
  }

  async handle(request: CommandRequest) {
    if (request.command !== this.baseCommand) {
      this.logger.error(`Unhandled command: ${request.command}`);
      return;
    }

    const subcommand = request.text ? request.text.split(' ')[0] : '';
    if (!isSlackCommandName(subcommand)) {
      return await this.helpResponse();
    }

    const handler = this.handlers.get(subcommand);
    if (!handler) {
      return await this.helpResponse();
    }

    const access = await this.slackAccessService.getBySlackId(request.team_id);
    const user = await this.usersService.getBySlackId(
      access.organizationToken,
      request.user_id,
    );
    if (!user) {
      return;
    }

    const slackClient = await this.slackAccessService.getSlackClient(
      access.organizationToken,
      access,
    );

    const openModal = async (
      view: ModalView,
      metadata: IModalMetadata = {},
    ) => {
      if (!view.private_metadata) {
        view.private_metadata = JSON.stringify({
          ...metadata,
        });
      }

      return await slackClient.views.open({
        trigger_id: request.trigger_id,
        view,
      });
    };

    const details: SlackCommandDetails = {
      command: {
        command: request.command,
        text: request.text,
      },
      user,
      openModal,
    };

    return await handler(details);
  }

  private async helpResponse() {
    const commandHelp = [`*${this.baseCommand} help* - See this message again`];
    for (const [command, options] of this.commands.entries()) {
      const helpText = options.helpText ? ` - ${options.helpText}` : '';
      commandHelp.push(`*${this.baseCommand} ${command}*${helpText}`);
    }
    return {
      response_type: 'ephemeral',
      text: `Here's what you can do with Flint:\n${commandHelp.join('\n')}`,
    };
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

    const options = getMetadata<SlackCommandOptions>(
      this.reflector,
      SLACK_COMMAND_NAME,
      methodRef,
    );
    if (options) {
      const { name } = options;
      this.commands.set(name, options);
      this.logger.log(
        `Mapping slack command: ${name} => ${instanceName}.${methodName}`,
      );
      this.handlers.set(name, handler);
    }
  }
}
