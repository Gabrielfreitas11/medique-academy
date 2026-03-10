export interface LogContext {
  requestId?: string;
  correlationId?: string;
  path?: string;
}

function base(level: 'INFO' | 'WARN' | 'ERROR', message: string, details: object = {}): void {
  console.log(JSON.stringify({ level, message, ...details }));
}

export const logger = {
  info: (message: string, context: LogContext, details: object = {}) =>
    base('INFO', message, { ...context, ...details }),
  warn: (message: string, context: LogContext, details: object = {}) =>
    base('WARN', message, { ...context, ...details }),
  error: (message: string, context: LogContext, details: object = {}) =>
    base('ERROR', message, { ...context, ...details }),
};
