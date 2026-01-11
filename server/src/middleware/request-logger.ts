import pino from 'pino';
import pinoHttpModule from 'pino-http';
import type { Options } from 'pino-http';
import { v4 as uuidv4 } from 'uuid';
import type { Request, Response, NextFunction, Handler } from 'express';
import type { IncomingMessage, ServerResponse } from 'http';
import { config } from '../config/index.js';

// Handle CJS/ESM interop for pino-http
const pinoHttp = (typeof pinoHttpModule === 'function'
  ? pinoHttpModule
  : (pinoHttpModule as unknown as { default: typeof pinoHttpModule }).default) as unknown as (
    opts?: Options
  ) => Handler;

export const logger = pino({
  level: config.logging.level,
  ...(config.isDev && {
    transport: {
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'SYS:standard',
        ignore: 'pid,hostname',
      },
    },
  }),
  formatters: {
    level: (label) => ({ level: label }),
  },
  timestamp: pino.stdTimeFunctions.isoTime,
});

export const requestLogger = pinoHttp({
  logger,
  genReqId: (req: IncomingMessage) => {
    const existingId = req.headers['x-request-id'];
    if (typeof existingId === 'string') {
      return existingId;
    }
    return uuidv4();
  },
  customProps: (req: IncomingMessage) => {
    const user = (req as unknown as { user?: { uid: string } }).user;
    return {
      userId: user?.uid,
    };
  },
  customLogLevel: (_req: IncomingMessage, res: ServerResponse, err?: Error) => {
    if (res.statusCode >= 500 || err) {
      return 'error';
    }
    if (res.statusCode >= 400) {
      return 'warn';
    }
    return 'info';
  },
  customSuccessMessage: (req: IncomingMessage, res: ServerResponse) => {
    return `${req.method} ${req.url} ${res.statusCode}`;
  },
  customErrorMessage: (req: IncomingMessage, res: ServerResponse) => {
    return `${req.method} ${req.url} ${res.statusCode}`;
  },
  serializers: {
    req: (req: IncomingMessage) => ({
      method: req.method,
      url: req.url,
    }),
    res: (res: ServerResponse) => ({
      statusCode: res.statusCode,
    }),
  },
});

// Attach requestId to request object for use in handlers
export const attachRequestId = (req: Request, _res: Response, next: NextFunction): void => {
  const reqWithId = req as { requestId?: string; id?: string };
  reqWithId.requestId = reqWithId.id ?? uuidv4();
  next();
};
