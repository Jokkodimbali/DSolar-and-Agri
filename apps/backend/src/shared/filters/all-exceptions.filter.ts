import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { frenchMessage } from './french-messages';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const request = ctx.getRequest();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const raw =
      exception instanceof HttpException
        ? exception.getResponse()
        : { message: 'Internal server error' };
    const body = typeof raw === 'string' ? { message: raw } : (raw as { message?: unknown });
    const payload = { ...body, message: frenchMessage(status, body.message) };

    console.error('[Exception]', {
      status,
      path: request.url,
      payload,
    });

    response.status(status).json({
      statusCode: status,
      path: request.url,
      error: payload,
      timestamp: new Date().toISOString(),
    });
  }
}
