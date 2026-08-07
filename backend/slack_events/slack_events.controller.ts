import { flintAppButton, linkButton } from '@backend/slack/blocks';
import { SignatureVerifier } from '@backend/slack/signature_verifier';
import { SlackAccessService } from '@backend/slack/slack_access.service';
import {
  Body,
  Controller,
  Headers,
  Logger,
  Post,
  RawBodyRequest,
  Req,
} from '@nestjs/common';

@Controller('slack-events')
export class SlackEventsController {
  private readonly logger = new Logger(SlackEventsController.name);

  constructor(
    private readonly signatureVerifier: SignatureVerifier,
    private readonly slackAccessService: SlackAccessService,
  ) {}

  @Post()
  async processEvent(
    @Req() req: RawBodyRequest<Request>,
    @Body() body: any,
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

      if (body.challenge) {
        return {
          challenge: body.challenge,
        };
      } else if (body?.event?.type === 'app_home_opened') {
        const client = await this.slackAccessService.getSlackClientByTeam(
          body?.team_id,
        );
        await client.views.publish({
          user_id: body?.event?.user,
          view: {
            type: 'home',
            blocks: [
              {
                type: 'header',
                text: {
                  type: 'plain_text',
                  text: 'Flint Shortcuts',
                },
              },
              {
                type: 'actions',
                elements: [
                  flintAppButton('/home', 'Home'),
                  flintAppButton('/1on1s', '1-on-1s'),
                  flintAppButton('/goals', 'Goals'),
                  flintAppButton('/journal', 'Journal'),
                ],
              },
              {
                type: 'divider',
              },
              {
                type: 'header',
                text: {
                  type: 'plain_text',
                  text: 'Get Started',
                },
              },
              {
                type: 'divider',
              },
              {
                type: 'section',
                text: {
                  type: 'mrkdwn',
                  text: '*Get feedback on your work*\nCreate a journal entry and share it',
                },
              },
              {
                type: 'actions',
                elements: [flintAppButton('/journal/new', 'New Journal Entry')],
              },
              {
                type: 'divider',
              },
              {
                type: 'section',
                text: {
                  type: 'mrkdwn',
                  text: '*Set expectations*\nCreate a personal or project goal',
                },
              },
              {
                type: 'actions',
                elements: [flintAppButton('/goals/new', 'New Goal')],
              },
              {
                type: 'divider',
              },
              {
                type: 'header',
                text: {
                  type: 'plain_text',
                  text: 'Support & Resources',
                },
              },
              {
                type: 'actions',
                elements: [
                  linkButton('https://flint.cc/help-center', 'Help Center'),
                  linkButton('https://flint.cc/support', 'Contact Support'),
                ],
              },
            ],
          },
        });
      }
    } catch (error) {
      this.logger.error(error, error.stack);
    }
  }
}
