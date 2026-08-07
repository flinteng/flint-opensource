import { UsersService } from '@backend/users/users.service';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UserRole, UserToken } from '@shared/types';

@Injectable()
export class AccessService {
  constructor(private readonly usersService: UsersService) {}

  async hasUserReadAccess(
    dataUserToken: UserToken,
    accessorUserToken: UserToken,
  ) {
    if (dataUserToken === accessorUserToken) {
      return true;
    }

    const dataUser = await this.usersService.getByToken(dataUserToken);
    const accessor = await this.usersService.getByToken(accessorUserToken);
    if (dataUser.organizationToken !== accessor.organizationToken) {
      return false;
    }
    if (accessor.role === UserRole.HR_ADMIN) {
      return true;
    }

    const isReport = await this.usersService.userReportsInto(
      dataUserToken,
      accessorUserToken,
    );
    return isReport;
  }

  async assertUserReadAccess(
    dataUserToken: UserToken,
    accessorUserToken: UserToken,
    ExceptionConstructor:
      | typeof NotFoundException
      | typeof BadRequestException
      | typeof ForbiddenException = NotFoundException,
  ) {
    const hasAccess = await this.hasUserReadAccess(
      dataUserToken,
      accessorUserToken,
    );
    if (!hasAccess) {
      throw new ExceptionConstructor();
    }
  }
}
