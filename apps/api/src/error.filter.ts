import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { Response } from 'express';
import { httpErrorBody } from './common/http-errors';

const NOT_FOUND = { code: 'NOT_FOUND', message: 'Topilmadi' };
const INTERNAL = { code: 'INTERNAL', message: 'Serverda xato yuz berdi' };

@Catch()
export class ErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(ErrorFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === 'object' && body !== null && 'code' in body && 'message' in body) {
        const retryIn = 'retryIn' in body && typeof body.retryIn === 'number' ? { retryIn: body.retryIn } : {};
        res.status(status).json({ code: body.code, message: body.message, ...retryIn });
        return;
      }
      if (status === HttpStatus.NOT_FOUND) {
        res.status(status).json(NOT_FOUND);
        return;
      }
      if (status < HttpStatus.INTERNAL_SERVER_ERROR) {
        res.status(status).json(httpErrorBody('BAD_REQUEST'));
        return;
      }
    }
    this.logger.error(exception);
    res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(INTERNAL);
  }
}
