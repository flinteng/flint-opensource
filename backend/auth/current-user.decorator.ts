import { ExecutionContext, createParamDecorator } from '@nestjs/common';

import { getCurrentUser, getCustomerUser, getImpersonator } from './auth';
import { ICustomerUserSnapshot, ISessionUserSnapshot } from './session_user';

export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): ISessionUserSnapshot =>
    getCurrentUser(ctx),
);

export const CustomerUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): ICustomerUserSnapshot =>
    getCustomerUser(ctx),
);

export const ImpersonatorUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): ISessionUserSnapshot =>
    getImpersonator(ctx),
);
