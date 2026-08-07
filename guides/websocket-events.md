# WebSocket Events

This guide covers how to implement real-time updates using WebSockets in Flint for collaborative features and live notifications.

## Overview

Flint uses Socket.io for WebSockets with:
- **Room-based subscriptions** - Clients join rooms by entity token
- **Access control** - Subscribe permission checked on join
- **Redis adapter** - Multi-server support
- **Type-safe events** - Shared event types

## Prerequisites

- Understanding of WebSockets and Socket.io
- Basic NestJS knowledge
- React hooks familiarity

## Architecture

- **Gateway**: `backend/**/websocket-events.gateway.ts` - WebSocket server
- **Event types**: `shared/webSocketEvents.ts` - Event definitions
- **Frontend hook**: `web/common/useWebSocketEvent.tsx` - React integration
- **Namespace**: `/websocket-events`
- **Transport**: WebSocket only (no long-polling)

## Step-by-Step Guide

### Step 1: Define Event Types

```typescript
// shared/webSocketEvents.ts
export enum WebSocketEventType {
  MY_FEATURE_UPDATED = 'MY_FEATURE_UPDATED',
  MY_FEATURE_DELETED = 'MY_FEATURE_DELETED',
  USER_TYPING = 'USER_TYPING',
}

export type WebSocketEventEntityToken =
  | MyFeatureToken
  | OneOnOneToken
  | string;

export interface IWebSocketEvent<T = any> {
  type: WebSocketEventType;
  entityToken: WebSocketEventEntityToken;
  payload?: T;
}

// Specific event payloads
export interface IMyFeatureUpdatedPayload {
  updatedFields: string[];
  updatedBy: UserToken;
}

export interface IUserTypingPayload {
  userToken: UserToken;
  displayName: string;
}
```

### Step 2: Create Gateway

```typescript
// backend/my-feature/websocket-events.gateway.ts
import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { CurrentUser } from '@backend/auth/current-user.decorator';
import { ISessionUserSnapshot } from '@backend/auth/session_user';
import { IWebSocketEvent, WebSocketEventType } from '@shared/webSocketEvents';
import { MyFeatureToken } from '@shared/my-feature';
import { AccessService } from '@backend/access/access.service';

@WebSocketGateway({
  namespace: '/websocket-events',
  transports: ['websocket'],
})
export class WebSocketEventsGateway {
  @WebSocketServer() server: Server;

  constructor(
    private readonly accessService: AccessService,
  ) {}

  @SubscribeMessage('subscribe')
  async subscribe(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @ConnectedSocket() client: Socket,
    @MessageBody() entityToken: MyFeatureToken,
  ) {
    // Check if user has access to this entity
    const hasAccess = await this.accessService.canUserRead(
      entityToken,
      currentUser.token,
    );

    if (!hasAccess) {
      return { error: 'Access denied' };
    }

    // Join room for this entity
    await client.join(entityToken);

    return { success: true };
  }

  @SubscribeMessage('unsubscribe')
  async unsubscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody() entityToken: string,
  ) {
    await client.leave(entityToken);
    return { success: true };
  }

  // Publish event to all subscribers in a room
  publish(event: IWebSocketEvent) {
    this.server.to(event.entityToken).emit(event.type, event);
  }
}
```

### Step 3: Publish Events from Service

```typescript
// backend/my-feature/my-feature.service.ts
import { Injectable } from '@nestjs/common';
import { WebSocketEventsGateway } from './websocket-events.gateway';
import {
  IWebSocketEvent,
  WebSocketEventType,
  IMyFeatureUpdatedPayload,
} from '@shared/webSocketEvents';

@Injectable()
export class MyFeatureService {
  constructor(
    private readonly wsGateway: WebSocketEventsGateway,
  ) {}

  async update(
    token: MyFeatureToken,
    request: UpdateMyFeatureRequest,
    currentUser: ICustomerUserSnapshot,
  ): Promise<IMyFeature> {
    const myFeature = await this.findOne(token);

    // Update fields
    if (request.title) myFeature.title = request.title;

    await this.myFeatures.save(myFeature);

    // Publish WebSocket event
    const event: IWebSocketEvent<IMyFeatureUpdatedPayload> = {
      type: WebSocketEventType.MY_FEATURE_UPDATED,
      entityToken: token,
      payload: {
        updatedFields: Object.keys(request),
        updatedBy: currentUser.token,
      },
    };

    this.wsGateway.publish(event);

    return myFeature;
  }

  async delete(token: MyFeatureToken): Promise<void> {
    await this.myFeatures.softRemove({ token });

    // Publish deletion event
    this.wsGateway.publish({
      type: WebSocketEventType.MY_FEATURE_DELETED,
      entityToken: token,
    });
  }
}
```

### Step 4: Register in Module

```typescript
// backend/my-feature/my-feature.module.ts
import { Module } from '@nestjs/common';
import { WebSocketEventsGateway } from './websocket-events.gateway';
import { AccessModule } from '@backend/access/access.module';

@Module({
  providers: [
    MyFeatureService,
    WebSocketEventsGateway,
  ],
  imports: [
    TypeOrmModule.forFeature([MyFeature]),
    AccessModule, // For access checking in gateway
  ],
  exports: [MyFeatureService],
})
export class MyFeatureModule {}
```

### Step 5: Use in Frontend

```tsx
// web/my-feature/MyFeatureDetail.tsx
import { useWebSocketEvent } from '@web/common/useWebSocketEvent';
import { WebSocketEventType, IMyFeatureUpdatedPayload } from '@shared/webSocketEvents';
import { useFindOne } from '@client/MyFeatureClient';
import React from 'react';

export const MyFeatureDetail: React.FC<{ token: MyFeatureToken }> = ({
  token,
}) => {
  const { data, mutate } = useFindOne(token);

  // Listen for updates
  useWebSocketEvent(
    token,
    WebSocketEventType.MY_FEATURE_UPDATED,
    (event) => {
      const payload = event.payload as IMyFeatureUpdatedPayload;
      console.log(`Updated by ${payload.updatedBy}`);

      // Refresh data from server
      mutate();
    },
    [mutate],
  );

  // Listen for deletion
  useWebSocketEvent(
    token,
    WebSocketEventType.MY_FEATURE_DELETED,
    () => {
      message.info('This item was deleted');
      navigate('/my-feature');
    },
    [navigate],
  );

  if (!data) return <Spin />;

  return (
    <div>
      <h1>{data.item.title}</h1>
    </div>
  );
};
```

## Common Patterns

### Typing Indicator

```typescript
// Backend gateway
@SubscribeMessage('typing')
async handleTyping(
  @CurrentUser() currentUser: ISessionUserSnapshot,
  @ConnectedSocket() client: Socket,
  @MessageBody() entityToken: string,
) {
  // Broadcast typing event to others in room (not sender)
  client.to(entityToken).emit(WebSocketEventType.USER_TYPING, {
    type: WebSocketEventType.USER_TYPING,
    entityToken,
    payload: {
      userToken: currentUser.token,
      displayName: currentUser.displayName,
    },
  });
}

// Frontend
const [typingUsers, setTypingUsers] = useState<string[]>([]);

useWebSocketEvent(
  entityToken,
  WebSocketEventType.USER_TYPING,
  (event) => {
    const payload = event.payload as IUserTypingPayload;

    setTypingUsers(prev => [...prev, payload.displayName]);

    // Clear after 3 seconds
    setTimeout(() => {
      setTypingUsers(prev =>
        prev.filter(name => name !== payload.displayName)
      );
    }, 3000);
  },
  [],
);

// Show typing indicator
{typingUsers.length > 0 && (
  <div>{typingUsers.join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing...</div>
)}
```

### Presence (Online Users)

```typescript
// Backend gateway
@SubscribeMessage('join')
async handleJoin(
  @CurrentUser() currentUser: ISessionUserSnapshot,
  @ConnectedSocket() client: Socket,
  @MessageBody() entityToken: string,
) {
  await client.join(entityToken);

  // Broadcast user joined
  this.server.to(entityToken).emit(WebSocketEventType.USER_JOINED, {
    type: WebSocketEventType.USER_JOINED,
    entityToken,
    payload: {
      userToken: currentUser.token,
      displayName: currentUser.displayName,
    },
  });
}

async handleDisconnect(client: Socket) {
  // Clean up user from all rooms
  const rooms = Array.from(client.rooms);

  rooms.forEach(room => {
    this.server.to(room).emit(WebSocketEventType.USER_LEFT, {
      type: WebSocketEventType.USER_LEFT,
      entityToken: room,
      payload: { /* user info */ },
    });
  });
}

// Frontend
const [onlineUsers, setOnlineUsers] = useState<UserToken[]>([]);

useWebSocketEvent(
  entityToken,
  WebSocketEventType.USER_JOINED,
  (event) => {
    setOnlineUsers(prev => [...prev, event.payload.userToken]);
  },
  [],
);

useWebSocketEvent(
  entityToken,
  WebSocketEventType.USER_LEFT,
  (event) => {
    setOnlineUsers(prev =>
      prev.filter(token => token !== event.payload.userToken)
    );
  },
  [],
);
```

### Optimistic Updates

```tsx
const { data, mutate } = useFindOne(token);
const [localData, setLocalData] = useState(data?.item);

// Update optimistically
const handleUpdate = async (newTitle: string) => {
  // Update UI immediately
  setLocalData(prev => ({ ...prev, title: newTitle }));

  try {
    await update(token, { title: newTitle });
    // Server will broadcast update, which triggers mutate
  } catch (error) {
    // Revert on error
    setLocalData(data?.item);
    message.error('Update failed');
  }
};

// Listen for server updates
useWebSocketEvent(
  token,
  WebSocketEventType.MY_FEATURE_UPDATED,
  () => {
    mutate(); // Refresh from server
  },
  [mutate],
);

// Use localData in UI
return <div>{localData.title}</div>;
```

### Broadcast to Multiple Rooms

```typescript
// Publish to related entities
async updateUser(userToken: UserToken, request: UpdateUserRequest) {
  await this.users.update(userToken, request);

  // Notify all related one-on-ones
  const oneOnOnes = await this.getOneOnOnesForUser(userToken);

  oneOnOnes.forEach(oneOnOne => {
    this.wsGateway.publish({
      type: WebSocketEventType.ONE_ON_ONE_UPDATED,
      entityToken: oneOnOne.token,
      payload: { reason: 'participant_updated' },
    });
  });
}
```

## Advanced Patterns

### Rate Limiting

```typescript
// Limit typing events
private typingRateLimit = new Map<string, number>();

@SubscribeMessage('typing')
async handleTyping(
  @CurrentUser() currentUser: ISessionUserSnapshot,
  @MessageBody() entityToken: string,
) {
  const key = `${currentUser.token}:${entityToken}`;
  const lastEmit = this.typingRateLimit.get(key) || 0;
  const now = Date.now();

  // Only emit once per second
  if (now - lastEmit < 1000) {
    return;
  }

  this.typingRateLimit.set(key, now);

  // Broadcast typing event
  this.server.to(entityToken).emit(/* ... */);
}
```

### Authentication

WebSockets automatically use session cookies:

```typescript
// Gateway receives authenticated user
@SubscribeMessage('subscribe')
async subscribe(
  @CurrentUser() currentUser: ISessionUserSnapshot, // Authenticated
  @MessageBody() entityToken: string,
) {
  // currentUser is from session
  if (!currentUser) {
    return { error: 'Not authenticated' };
  }

  // Proceed with subscription
}
```

### Error Handling

```typescript
// Gateway
@SubscribeMessage('subscribe')
async subscribe(
  @CurrentUser() currentUser: ISessionUserSnapshot,
  @ConnectedSocket() client: Socket,
  @MessageBody() entityToken: string,
) {
  try {
    const hasAccess = await this.accessService.canUserRead(
      entityToken,
      currentUser.token,
    );

    if (!hasAccess) {
      client.emit('error', { message: 'Access denied' });
      return { error: 'Access denied' };
    }

    await client.join(entityToken);
    return { success: true };
  } catch (error) {
    client.emit('error', { message: error.message });
    return { error: error.message };
  }
}

// Frontend
const handleError = (error: any) => {
  console.error('WebSocket error:', error);
  message.error('Connection error');
};

// Socket.io automatically handles reconnection
```

## Testing

### Test Gateway

```typescript
// backend/my-feature/websocket-events.gateway.spec.ts
import { Test } from '@nestjs/testing';
import { WebSocketEventsGateway } from './websocket-events.gateway';
import { Socket } from 'socket.io';

describe('WebSocketEventsGateway', () => {
  let gateway: WebSocketEventsGateway;
  let mockSocket: Partial<Socket>;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [WebSocketEventsGateway, /* ... */],
    }).compile();

    gateway = module.get<WebSocketEventsGateway>(WebSocketEventsGateway);

    mockSocket = {
      join: jest.fn(),
      leave: jest.fn(),
      to: jest.fn().mockReturnThis(),
      emit: jest.fn(),
    };
  });

  it('should allow subscription with access', async () => {
    const result = await gateway.subscribe(
      { token: 'u_test', /* ... */ } as any,
      mockSocket as Socket,
      'mf_test123',
    );

    expect(result).toEqual({ success: true });
    expect(mockSocket.join).toHaveBeenCalledWith('mf_test123');
  });

  it('should reject subscription without access', async () => {
    // Mock access check to return false
    const result = await gateway.subscribe(
      { token: 'u_other', /* ... */ } as any,
      mockSocket as Socket,
      'mf_test123',
    );

    expect(result).toEqual({ error: 'Access denied' });
    expect(mockSocket.join).not.toHaveBeenCalled();
  });
});
```

### Manual Testing

1. **Open browser console:**
   ```javascript
   // Connect to WebSocket
   const socket = io('http://localhost:8080/websocket-events', {
     transports: ['websocket'],
   });

   // Subscribe to entity
   socket.emit('subscribe', 'mf_test123', (response) => {
     console.log('Subscribed:', response);
   });

   // Listen for events
   socket.on('MY_FEATURE_UPDATED', (event) => {
     console.log('Update received:', event);
   });
   ```

2. **Trigger update from another tab**

3. **Verify event received in console**

## Common Pitfalls

1. **Not handling access control**
   ```typescript
   // ❌ BAD - anyone can subscribe
   @SubscribeMessage('subscribe')
   async subscribe(client: Socket, entityToken: string) {
     await client.join(entityToken);
   }

   // ✅ GOOD - check access
   @SubscribeMessage('subscribe')
   async subscribe(
     @CurrentUser() currentUser: ISessionUserSnapshot,
     @ConnectedSocket() client: Socket,
     @MessageBody() entityToken: string,
   ) {
     const hasAccess = await this.checkAccess(entityToken, currentUser);
     if (!hasAccess) return { error: 'Access denied' };
     await client.join(entityToken);
   }
   ```

2. **Forgetting to cleanup subscriptions**
   ```tsx
   // ❌ BAD - hook dependencies missing
   useWebSocketEvent(token, EventType.UPDATED, handleUpdate);

   // ✅ GOOD - include dependencies
   useWebSocketEvent(token, EventType.UPDATED, handleUpdate, [handleUpdate]);
   ```

3. **Publishing too frequently**
   - Use debouncing/throttling for rapid updates
   - Combine multiple changes into single event

4. **Not handling disconnections**
   - Frontend automatically reconnects
   - Backend should clean up on disconnect

5. **Sending large payloads**
   ```typescript
   // ❌ BAD - sending entire entity
   this.wsGateway.publish({
     type: EventType.UPDATED,
     entityToken: token,
     payload: { entireEntity: largeObject },
   });

   // ✅ GOOD - send minimal data, let client refetch
   this.wsGateway.publish({
     type: EventType.UPDATED,
     entityToken: token,
     payload: { updatedFields: ['title'] },
   });
   ```

## Complete Example

See the real implementation in:
- Backend: `backend/one-on-one/websocket-events.gateway.ts`
- Frontend: `web/common/useWebSocketEvent.tsx`
- Events: `shared/webSocketEvents.ts`

## Related Guides

- [Adding Entities](./adding-entities.md) - Entities that need real-time updates
- [Authentication & Authorization](./authentication-authorization.md) - Securing WebSocket subscriptions

## Real Examples in Codebase

- Gateway: `backend/one-on-one/websocket-events.gateway.ts`
- Event publishing: `backend/one-on-one/one-on-ones.service.ts`
- Frontend usage: `web/1on1s/OneOnOneDetail.tsx`
- Event types: `shared/webSocketEvents.ts`
