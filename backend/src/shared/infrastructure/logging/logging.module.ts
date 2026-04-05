import { DynamicModule, Global, Module } from '@nestjs/common';
import {
  INFRASTRUCTURE_LOGGER,
  LOGGING_MODULE_ERROR_MESSAGES,
} from './logging.constants';
import { InfrastructureLoggerService } from './services/infrastructure-logger.service';

const LOGGING_MODULE_PROVIDERS = [
  InfrastructureLoggerService,
  {
    provide: INFRASTRUCTURE_LOGGER,
    useExisting: InfrastructureLoggerService,
  },
] as const;

@Global()
@Module({})
export class LoggingModule {
  private static isRegistered = false;

  static forRoot(): DynamicModule {
    if (LoggingModule.isRegistered) {
      throw new Error(LOGGING_MODULE_ERROR_MESSAGES.MULTIPLE_REGISTRATIONS);
    }

    LoggingModule.isRegistered = true;

    return {
      module: LoggingModule,
      global: true,
      providers: [...LOGGING_MODULE_PROVIDERS],
      exports: [INFRASTRUCTURE_LOGGER],
    };
  }
}
