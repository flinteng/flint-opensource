import { redirect } from '@backend/common/redirect';
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
} from '@nestjs/common';
import { Response } from 'express';

export class UnauthorizedEmailException extends HttpException {
  constructor(public email: string) {
    super('Unauthorized email', 401);
  }
}

@Catch(UnauthorizedEmailException)
export class UnauthorizedEmailExceptionFilter implements ExceptionFilter {
  catch(exception: UnauthorizedEmailException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const status = exception.getStatus();

    response.status(status);
    redirect(response, `/auth/login?invalid_email=${exception.email}`);
  }
}
