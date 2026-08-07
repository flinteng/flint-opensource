import { redirect } from '@backend/common/redirect';
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
} from '@nestjs/common';
import { Response } from 'express';

export class InvalidTokenException extends HttpException {
  constructor() {
    super('Invalid token', 401);
  }
}

@Catch(InvalidTokenException)
export class InvalidTokenExceptionFilter implements ExceptionFilter {
  catch(exception: InvalidTokenException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const status = exception.getStatus();

    response.status(status);
    redirect(response, `/auth/login`);
  }
}
