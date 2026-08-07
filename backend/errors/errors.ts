import {
  getCurrentUserFromRequest,
  getImpersonatorFromRequest,
} from '@backend/auth/auth';
import Bugsnag from '@bugsnag/node';
import BugsnagPluginExpress from '@bugsnag/plugin-express';
import {
  ArgumentsHost,
  Catch,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { OrganizationToken, UserRole, UserToken } from '@shared/types';
import { Request } from 'express';
import { pickBy } from 'lodash';

import { config } from '../config';
import { extractRequestInfo } from './request-info';

const ALLOWED_HEADERS = [
  'host',
  'cache-control',
  'user-agent',
  'content-type',
  'accept-language',
  'rndr-id',
];

@Catch()
export class ErrorReporterFilter extends BaseExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    let statusCode: number;
    const request = ctx.getRequest<Request>();

    let shouldReport = true;
    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      // We ignore ForbiddenExceptions that aren't 'interactive' (ex: POST/PUT/PATCH).
      if (request.method == 'GET' && statusCode === 403) {
        shouldReport = false;
      }
      if (statusCode >= 400 && statusCode < 500 && statusCode !== 403) {
        shouldReport = false;
      }
    } else {
      statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    }
    if (shouldReport) {
      reportError(exception, request);
    }
    super.catch(exception, host);
  }
}

export const getRequestAndMetadataFromReq = (request: Request) => {
  const requestInfo = extractRequestInfo(request);
  return {
    metadata: requestInfo,
    requestInfo: {
      clientIp: requestInfo.clientIp,
      headers: requestInfo.headers
        ? redactHeaders(requestInfo.headers, ALLOWED_HEADERS)
        : undefined,
      httpMethod: requestInfo.httpMethod,
      url: requestInfo.url,
      referer: requestInfo.referer,
    },
  };
};

export const reportError = (error: any, request: Request) => {
  Bugsnag.notify(
    error,
    (event) => {
      const { requestInfo } = getRequestAndMetadataFromReq(request);
      event.addMetadata('request', { ...requestInfo });
      const user = getCurrentUserFromRequest(request);
      const impersonator = getImpersonatorFromRequest(request);
      event.setUser(user?.token);
      const userMetadata: UserMetadata = {};
      if (user) {
        userMetadata.user = {
          token: user?.token,
          organizationToken: user.organizationToken,
          role: user.role,
        };
      }
      if (impersonator) {
        userMetadata.impersonator = {
          token: impersonator?.token,
        };
      }
      event.addMetadata('user', userMetadata);
    },
    (err) => {
      if (err) {
        console.error('Failed to send bugsnag: ', err);
      }
    },
  );
};

export const initializeErrorReporting = () => {
  Bugsnag.start({
    apiKey: process.env.BUGSNAG_API_KEY,
    plugins: [BugsnagPluginExpress],
    enabledReleaseStages: ['staging', 'production'],
    releaseStage: config.nodeEnv,
    onUncaughtException: (err) => {
      console.error('Uncaught exception: ', err);
    },
    onUnhandledRejection: (err) => {
      console.error('Unhandled rejection: ', err);
    },
  });
};

const redactHeaders = (headers: Record<string, string>, allow: string[]) =>
  pickBy(headers, (_, key) => allow.includes(key));

interface UserMetadata {
  user?: {
    token: UserToken;
    organizationToken?: OrganizationToken;
    role: UserRole;
  };
  impersonator?: {
    token: UserToken;
  };
}
