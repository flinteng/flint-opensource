import { DynamicModule, Global, Module } from '@nestjs/common';

import { DeactivationController } from './deactivation.controller';
import { DeactivationService } from './deactivation.service';
import { DisabledDeactivationService } from './disabled-deactivation.service';

@Global()
@Module({
  exports: [DeactivationService],
  providers: [],
  controllers: [DeactivationController],
})
export class DeactivationModule {
  /**
   * Used by bedrock (and any future entrypoints) that
   * don't bind all modules that use `DeactivationService#addDeactivator`
   * and therefore can not safely deactivate a user.
   */
  static disabled(): DynamicModule {
    return {
      module: DeactivationModule,
      providers: [
        {
          provide: DeactivationService,
          useClass: DisabledDeactivationService,
        },
      ],
    };
  }

  /**
   * Used by `AppModule` / `main.ts` which binds all modules.
   */
  static enabled(): DynamicModule {
    return {
      module: DeactivationModule,
      providers: [DeactivationService],
    };
  }
}
