import { ExecutionContext, Injectable } from '@nestjs/common';
import { UserRole } from '@shared/types';

import { getCurrentUser, getImpersonator } from './auth';

@Injectable()
export class InternalGuard {
  async canActivate(context: ExecutionContext) {
    const impersonator = getImpersonator(context);
    if (impersonator) {
      return true;
    }

    const user = getCurrentUser(context);
    return [UserRole.SUPER, UserRole.OPERATIONS].includes(user.role);
  }
}
