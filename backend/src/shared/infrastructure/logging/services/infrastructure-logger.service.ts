import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { createWriteStream, mkdirSync, type WriteStream } from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';
import type {
  InfrastructureLogContext,
  InfrastructureLoggerContract,
} from '../contracts/infrastructure-logger.contract';
import {
  LOGGING_DEFAULTS,
  LOGGING_ENVIRONMENT_VARIABLES,
  LOGGING_LEVELS,
} from '../logging.constants';

interface SerializedInfrastructureLogContext extends InfrastructureLogContext {
  timestamp: string;
  level: string;
  error?: {
    name: string;
    message: string;
    stack?: string;
  };
}

@Injectable()
export class InfrastructureLoggerService
  implements InfrastructureLoggerContract, OnModuleDestroy
{
  private readonly logger = new Logger(InfrastructureLoggerService.name);
  private readonly logFilePath = this.resolveLogFilePath();
  private readonly writeStream: WriteStream;

  constructor() {
    mkdirSync(dirname(this.logFilePath), { recursive: true });
    this.writeStream = createWriteStream(this.logFilePath, {
      flags: 'a',
      encoding: 'utf8',
    });
  }

  info(context: InfrastructureLogContext): void {
    this.write(LOGGING_LEVELS.INFO, context);
  }

  warn(context: InfrastructureLogContext): void {
    this.write(LOGGING_LEVELS.WARN, context);
  }

  error(context: InfrastructureLogContext, error?: unknown): void {
    this.write(LOGGING_LEVELS.ERROR, context, error);
  }

  onModuleDestroy(): void {
    this.writeStream.end();
  }

  private write(
    level: string,
    context: InfrastructureLogContext,
    error?: unknown,
  ): void {
    const entry: SerializedInfrastructureLogContext = {
      timestamp: new Date().toISOString(),
      level,
      ...context,
      ...(error ? { error: this.serializeError(error) } : {}),
    };

    const serializedEntry = JSON.stringify(entry);

    this.writeStream.write(`${serializedEntry}\n`);
    this.writeToConsole(level, serializedEntry, error);
  }

  private writeToConsole(
    level: string,
    serializedEntry: string,
    error?: unknown,
  ): void {
    if (level === LOGGING_LEVELS.ERROR) {
      this.logger.error(
        serializedEntry,
        error instanceof Error ? error.stack : undefined,
      );
      return;
    }

    if (level === LOGGING_LEVELS.WARN) {
      this.logger.warn(serializedEntry);
      return;
    }

    this.logger.log(serializedEntry);
  }

  private resolveLogFilePath(): string {
    const configuredPath =
      process.env[LOGGING_ENVIRONMENT_VARIABLES.FILE_PATH] ??
      LOGGING_DEFAULTS.FILE_PATH;

    return isAbsolute(configuredPath)
      ? configuredPath
      : join(process.cwd(), configuredPath);
  }

  private serializeError(error: unknown): {
    name: string;
    message: string;
    stack?: string;
  } {
    if (error instanceof Error) {
      return {
        name: error.name,
        message: error.message,
        stack: error.stack,
      };
    }

    return {
      name: 'UnknownError',
      message: typeof error === 'string' ? error : 'Unknown error',
    };
  }
}
