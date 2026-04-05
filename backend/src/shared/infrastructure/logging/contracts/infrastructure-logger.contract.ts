export interface InfrastructureLogContext {
  module: string;
  operation: string;
  entity?: string;
  status?: string;
  recordId?: string;
  key?: string;
  count?: number;
  metadata?: Record<string, unknown>;
  message?: string;
}

export interface InfrastructureLoggerContract {
  info(context: InfrastructureLogContext): void;
  warn(context: InfrastructureLogContext): void;
  error(context: InfrastructureLogContext, error?: unknown): void;
}
