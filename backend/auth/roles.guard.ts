import { ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { getCurrentUser } from './auth';
import { ROLES_METADATA } from './roles.decorator';

@Injectable()
export class RolesGuard {
  constructor(private readonly reflector: Reflector) {}

  async canActivate(context: ExecutionContext) {
    const classRoles = this.reflector.get<string[]>(
      ROLES_METADATA,
      context.getClass(),
    );
    const handlerRoles = this.reflector.get<string[]>(
      ROLES_METADATA,
      context.getHandler(),
    );

    const user = getCurrentUser(context);
    const hasClassRoles = !!classRoles && classRoles.length > 0;
    const hasHandlerRoles = !!handlerRoles && handlerRoles.length > 0;
    const roles = hasHandlerRoles
      ? handlerRoles
      : hasClassRoles
      ? classRoles
      : null;
    const matchesRole = !roles || roles.includes(user?.role);

    // otherwise ensure authenticated and check role only if necessary
    return user && matchesRole;
  }
}
