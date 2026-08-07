import { Logger } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { createClient } from 'redis';
import { Server, ServerOptions } from 'socket.io';

import { sessionHandler } from './sessionHandler';

export class RedisIoAdapter extends IoAdapter {
  private readonly logger = new Logger(RedisIoAdapter.name);

  private adapterConstructor: ReturnType<typeof createAdapter>;

  async connectToRedis(): Promise<void> {
    const pubClient = createClient({
      url: `redis://${process.env.REDIS_HOST}:6379`,
    });
    const subClient = pubClient.duplicate();
    await pubClient.connect();
    await subClient.connect();
    this.adapterConstructor = createAdapter(pubClient, subClient);
  }

  createIOServer(port: number, options?: ServerOptions): Server {
    const server: Server = super.createIOServer(port, options);
    server.adapter(this.adapterConstructor);
    // this line ensures that session will be populated on socket.request.session
    server.engine.use(sessionHandler);
    server.engine.on('connection_error', (err) => {
      this.logger.error(`Socket IO connection failure: ${err.message}`);
    });
    return server;
  }
}
