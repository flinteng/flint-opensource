import { EventsService } from '@backend/events/events.service';
import { SignatureVerifier } from '@backend/slack/signature_verifier';
import { SlackTrackingService } from '@backend/slack/slack_tracking.service';
import {
  Body,
  Controller,
  Headers,
  Logger,
  Post,
  RawBodyRequest,
  Req,
} from '@nestjs/common';
import { createNotificationInteractionEvent } from '@shared/events';

import { InteractionsHandler } from './InteractionsHandler';
import { CommandHandler } from './commands/CommandHandler';
import { CommandRequest } from './commands/commands';
import { KnownInteraction } from './interactions';

@Controller('slack-interactions')
export class SlackInteractionsController {
  private readonly logger = new Logger(SlackInteractionsController.name);

  constructor(
    private readonly eventsService: EventsService,
    private readonly signatureVerifier: SignatureVerifier,
    private readonly slackTrackingService: SlackTrackingService,
    private readonly interfactionsHandler: InteractionsHandler,
    private readonly commandHandler: CommandHandler,
  ) {}

  @Post('commands')
  async processSlashCommand(
    @Req() req: RawBodyRequest<Request>,
    @Body() body: CommandRequest,
    @Headers('x-slack-signature') signature: string,
    @Headers('x-slack-request-timestamp') timestampStr: string,
  ) {
    try {
      const valid = this.signatureVerifier.verify({
        signature,
        timestampSec: parseInt(timestampStr, 10),
        body: req.rawBody.toString(),
      });

      if (!valid) {
        this.logger.error('Received invalid slack signature in request');
        return;
      }

      return await this.commandHandler.handle(body);
    } catch (error) {
      this.logger.error(error, error.stack);
    }
  }

  @Post()
  async processInteractions(
    @Req() req: RawBodyRequest<Request>,
    @Body() body: InteractionRequest,
    @Headers('x-slack-signature') signature: string,
    @Headers('x-slack-request-timestamp') timestampStr: string,
  ) {
    try {
      const valid = this.signatureVerifier.verify({
        signature,
        timestampSec: parseInt(timestampStr, 10),
        body: req.rawBody.toString(),
      });
      if (!valid) {
        this.logger.error('Received invalid slack signature in request');
        return;
      }

      const payload = JSON.parse(body.payload) as KnownInteraction;
      const handleResult = await this.interfactionsHandler.handle(payload);
      if (handleResult.handled) {
        return handleResult.response;
      }

      const parseResult =
        await this.slackTrackingService.parseInteractionMetadata(payload);
      if (!parseResult) {
        return;
      }
      const { user, metadata } = parseResult;
      await this.eventsService.record(
        createNotificationInteractionEvent(user, metadata),
      );
    } catch (error) {
      this.logger.error(error, error.stack);
    }
  }
}

interface InteractionRequest {
  payload: string;
}
