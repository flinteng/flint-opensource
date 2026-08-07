import { NestFactory } from '@nestjs/core';
import { Logger } from 'nestjs-pino';

import { BedrockAppModule } from './bedrock-app.module';
import { initializeErrorReporting } from './errors/errors';

async function bootstrap() {
  initializeErrorReporting();
  const app = await NestFactory.createApplicationContext(BedrockAppModule);
  if (!['development', 'testing'].includes(process.env.NODE_ENV)) {
    app.useLogger(app.get(Logger));
  }

  app.enableShutdownHooks();
}

bootstrap();
