import { Injectable } from '@nestjs/common';
import { OrganizationToken, UserToken } from '@shared/types';

import { Deactivator } from './deactivation.service';

@Injectable()
export class DisabledDeactivationService {
  async deactivateUser(
    userToken: UserToken,
    organizationToken: OrganizationToken,
  ) {
    throw new Error(
      'Can not deactivate users when using `DeactivationModule.disabled()`',
    );
  }

  addDeactivator(deactivator: Deactivator) {}
}
