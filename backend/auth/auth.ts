import { ExecutionContext, InternalServerErrorException } from '@nestjs/common';
import { Request } from 'express';

import { ICustomerUserSnapshot, ISessionUserSnapshot } from './session_user';

export const getCurrentUser = (ctx: ExecutionContext) => {
  const request = getRequest(ctx);
  return getCurrentUserFromRequest(request);
};

export const getCustomerUser = (ctx: ExecutionContext) => {
  const request = getRequest(ctx);
  const currentUser = getCurrentUserFromRequest(request);
  if (!currentUser.organizationToken) {
    throw new InternalServerErrorException();
  }

  return currentUser as ICustomerUserSnapshot;
};

export const getImpersonating = (ctx: ExecutionContext) => {
  const request = getRequest(ctx);
  return getImpersonatingFromRequest(request);
};

export const getImpersonator = (ctx: ExecutionContext) => {
  const request = getRequest(ctx);
  return getImpersonatorFromRequest(request);
};

export const getCurrentUserFromRequest = (
  request: Request,
): ISessionUserSnapshot | null => {
  const impersonating = (request.session as any)?.impersonating;
  return impersonating ?? getUserFromRequest(request);
};

export const getImpersonatingFromRequest = (
  request: Request,
): ISessionUserSnapshot | null => {
  return (request.session as any)?.impersonating as ISessionUserSnapshot;
};

export const getImpersonatorFromRequest = (
  request: Request,
): ISessionUserSnapshot | undefined => {
  return (request.session as any)?.impersonating
    ? getUserFromRequest(request)
    : undefined;
};

// if context is http, use request.user, otherwise use request.session.passport.user
export const getUserFromRequest = (request: any) =>
  (request.user ?? request?.session?.passport?.user) as ISessionUserSnapshot;

export const getRequest = (ctx: ExecutionContext): Request => {
  if (ctx.getType() === 'http') {
    return ctx.switchToHttp().getRequest<Request>();
  } else if (ctx.getType() === 'ws') {
    const client = ctx.switchToWs().getClient();
    return client.request;
  }
};
