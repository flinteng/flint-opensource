import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import {
  BadRequestException,
  Body,
  Controller,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CreateSandboxRequest, IOrganization, UserRole } from '@shared/types';

import { SandboxService } from './sandbox.service';

@Controller('sandbox')
@UseGuards(RolesGuard)
@Roles(UserRole.SUPER, UserRole.OPERATIONS)
export class SandboxController {
  constructor(private readonly sandboxService: SandboxService) {}

  @Post()
  async createSandbox(
    @Body() request: CreateSandboxRequest,
  ): Promise<IOrganization> {
    if (!request.name) {
      throw new BadRequestException();
    }

    return await this.sandboxService.createSandbox(
      request.name,
      request.managerName,
      request.reportName,
    );
  }
}
