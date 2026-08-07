import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import { UsersService } from '@backend/users/users.service';
import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  DefaultValuePipe,
  Delete,
  Get,
  NotFoundException,
  Param,
  ParseBoolPipe,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  FLINT_INTERNAL_USER_ROLES,
  IOrganization,
  OrganizationToken,
} from '@shared/types';
import { ILike } from 'typeorm';

import { OrganizationsService } from './organizations.service';

@Controller('organizations')
@UseGuards(RolesGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class OrganizationsController {
  constructor(
    private readonly organizationsService: OrganizationsService,
    private readonly usersService: UsersService,
  ) {}

  @Post()
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  create(@Body() attributes: Partial<IOrganization>) {
    return this.organizationsService.insert(attributes);
  }

  @Patch(':organizationToken')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  update(
    @Param('organizationToken') organizationToken: OrganizationToken,
    @Body() attributes: Partial<IOrganization>,
  ) {
    return this.organizationsService.update(organizationToken, attributes);
  }

  @Get(':organizationToken')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  async organization(
    @Param('organizationToken') organizationToken: OrganizationToken,
  ): Promise<IOrganization> {
    const organization = await this.organizationsService.getByToken(
      organizationToken,
    );
    if (!organization) {
      throw new NotFoundException();
    }

    return organization;
  }

  @Post(':organizationToken/activation')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  activate(@Param('organizationToken') organizationToken: OrganizationToken) {
    return this.organizationsService.activate(organizationToken);
  }

  @Delete(':organizationToken/activation')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  deactivate(@Param('organizationToken') organizationToken: OrganizationToken) {
    return this.organizationsService.deactivate(organizationToken);
  }

  @Get()
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  find(
    @Query('skip', ParseIntPipe) skip: number,
    @Query('limit', ParseIntPipe) limit: number,
    @Query('sandboxes', new DefaultValuePipe(false), ParseBoolPipe)
    sandboxes: boolean,
    @Query('query') query?: string,
  ) {
    return this.organizationsService.findWhere(skip, limit, {
      sandboxMode: sandboxes ? undefined : false,
      name: query ? ILike(`%${query}%`) : undefined,
    });
  }

  @Delete(':organizationToken')
  @Roles(...FLINT_INTERNAL_USER_ROLES)
  remove(@Param('organizationToken') organizationToken: OrganizationToken) {
    return this.organizationsService.delete(organizationToken);
  }
}
