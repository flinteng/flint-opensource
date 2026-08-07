import { CurrentUser } from '@backend/auth/current-user.decorator';
import { ISessionUserSnapshot } from '@backend/auth/session_user';
import { Inject, Logger, forwardRef } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { OneOnOneToken } from '@shared/one-on-one';
import {
  IWebSocketEvent,
  WebSocketEventEntityToken,
  WebSocketEventType,
} from '@shared/webSocketEvents';
import { Server, Socket } from 'socket.io';

import { OneOnOnesService } from './one-on-ones.service';

@WebSocketGateway({
  namespace: '/websocket-events',
  transports: ['websocket'],
})
export class WebSocketEventsGateway {
  private readonly logger: Logger = new Logger('MessageGateway');

  constructor(
    @Inject(forwardRef(() => OneOnOnesService))
    private readonly oneOnOnesService: OneOnOnesService,
  ) {}

  @WebSocketServer() server: Server;

  @SubscribeMessage('subscribe')
  async subscribe(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @ConnectedSocket() client: Socket,
    @MessageBody() eventEntityToken: WebSocketEventEntityToken,
  ) {
    this.logger.log(
      `Client subscribing to: ${eventEntityToken}, ${currentUser.token}`,
    );
    const hasAccess = await this.oneOnOnesService.canAccess(
      eventEntityToken,
      currentUser.token,
    );
    if (!hasAccess) {
      this.logger.error(
        `${currentUser.token} cannot access ${eventEntityToken} -- ignoring`,
      );
      return;
    }

    await client.join(eventEntityToken);
  }

  @SubscribeMessage('publish')
  async clientPublish(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @MessageBody() event: IWebSocketEvent,
  ) {
    this.logger.log(
      `Client published: ${event.type}, ${event.entityToken}, ${JSON.stringify(
        event.payload,
      )}`,
    );
    const hasAccess = await this.oneOnOnesService.canAccess(
      event.entityToken,
      currentUser.token,
    );
    if (!hasAccess) {
      this.logger.error(
        `${currentUser.token} cannot access ${event.entityToken} -- ignoring`,
      );
      return;
    }

    if (
      [WebSocketEventType.TYPING, WebSocketEventType.PRESENCE].includes(
        event.type,
      )
    ) {
      this.publish(event);
    }
  }

  @SubscribeMessage('unsubscribe')
  async unsubscribe(client: Socket, oneOnOneToken: OneOnOneToken) {
    this.logger.log(`Client unsubscribed: ${oneOnOneToken}`);
    await client.leave(oneOnOneToken);
  }

  publish(event: IWebSocketEvent) {
    return this.server.to(event.entityToken).emit(event.type, event);
  }
}
