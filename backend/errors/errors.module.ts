import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { IS_DEVELOPMENT } from '@web/common/const';

import { ErrorReporterFilter } from './errors';

@Module({
  imports: [],
  controllers: [],
  providers: IS_DEVELOPMENT
    ? []
    : [
        {
          provide: APP_FILTER,
          useClass: ErrorReporterFilter,
        },
      ],
  exports: [],
})
export class ErrorsModule {}
