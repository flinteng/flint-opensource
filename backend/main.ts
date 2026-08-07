import Bugsnag from '@bugsnag/js';
import { ClassSerializerInterceptor } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory, Reflector } from '@nestjs/core';
import compression from 'compression';
import { Logger } from 'nestjs-pino';
import passport from 'passport';

import { AppModule } from './app.module';
import { initializeErrorReporting } from './errors/errors';
import { RedisIoAdapter } from './redis.adapter';
import { sessionHandler } from './sessionHandler';

async function bootstrap() {
  initializeErrorReporting();
  const middleware = Bugsnag.getPlugin('express');
  const app = await NestFactory.create(AppModule, {
    rawBody: true,
  });

  const isDevelopment = process.env.NODE_ENV === 'development';
  if (!['development', 'testing'].includes(process.env.NODE_ENV)) {
    app.enableCors({
      credentials: true,
      origin: process.env.CORS_ORIGIN,
      methods: ['POST', 'PATCH', 'DELETE', 'PUT', 'GET', 'OPTIONS', 'HEAD'],
      allowedHeaders: 'Content-Type',
    });
    app.useLogger(app.get(Logger));
  }

  const redisIoAdapter = new RedisIoAdapter(app);
  await redisIoAdapter.connectToRedis();
  app.useWebSocketAdapter(redisIoAdapter);

  app.enableShutdownHooks();
  app.setGlobalPrefix('api', {
    exclude: ['/.well-known/microsoft-identity-association.json'],
  });
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));
  const configService = app.get(ConfigService);
  const PORT = configService.get<string>('PORT');
  app.use(middleware.requestHandler);
  app.use(sessionHandler);
  app.use(passport.initialize());
  app.use(passport.session());
  app.use(middleware.errorHandler);
  if (isDevelopment) {
    app.use(compression());
  }
  await app.listen(PORT);
}

bootstrap();
