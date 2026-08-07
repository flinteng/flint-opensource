import { CurrentUser } from '@backend/auth/current-user.decorator';
import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import { ISessionUserSnapshot } from '@backend/auth/session_user';
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  CreateTagGroupRequest,
  CreateTagGroupResponse,
  CreateTagRequest,
  CreateTagResponse,
  DeleteTagResponse,
  GetTagGroupResponse,
  ListTagGroupsResponse,
  TagGroupToken,
  TagToken,
  UpdateTagGroupRequest,
  UpdateTagGroupResponse,
  UpdateTagRequest,
} from '@shared/tags';
import { CUSTOMER_USER_ROLES } from '@shared/types';

import { TagService } from './tag.service';

@Controller('tags')
@UseGuards(RolesGuard)
@Roles(...CUSTOMER_USER_ROLES)
export class TagController {
  constructor(private readonly tagService: TagService) {}

  @Get('groups')
  async listGroups(
    @CurrentUser() currentUser: ISessionUserSnapshot,
  ): Promise<ListTagGroupsResponse> {
    return await this.tagService.listGroups(currentUser);
  }

  @Post('groups')
  async createGroup(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Body() request: CreateTagGroupRequest,
  ): Promise<CreateTagGroupResponse> {
    return await this.tagService.createGroup(currentUser, request);
  }

  @Delete('group/:groupToken')
  async deleteGroup(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('groupToken') groupToken: TagGroupToken,
  ): Promise<void> {
    return await this.tagService.deleteGroup(currentUser, groupToken);
  }

  @Put('group/:groupToken')
  async updateGroup(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('groupToken') groupToken: TagGroupToken,
    @Body() request: UpdateTagGroupRequest,
  ): Promise<UpdateTagGroupResponse> {
    const response = await this.tagService.updateGroup(
      currentUser,
      groupToken,
      request,
    );
    if (!response) {
      throw new BadRequestException();
    }
    return response;
  }

  @Get('group/:groupToken')
  async getGroup(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('groupToken') groupToken: TagGroupToken,
  ): Promise<GetTagGroupResponse> {
    const response = await this.tagService.getGroup(currentUser, groupToken);
    if (!response) {
      throw new BadRequestException();
    }
    return response;
  }

  @Put(':token')
  async update(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Body() request: UpdateTagRequest,
  ) {
    const response = await this.tagService.update(currentUser, request);
    if (!response) {
      throw new BadRequestException();
    }
    return response;
  }

  @Post()
  async create(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Body() request: CreateTagRequest,
  ): Promise<CreateTagResponse> {
    const response = await this.tagService.create(currentUser, request);
    if (!response) {
      throw new BadRequestException();
    }
    return response;
  }

  @Delete(':token')
  async deleteTag(
    @CurrentUser() currentUser: ISessionUserSnapshot,
    @Param('token') token: TagToken,
  ): Promise<DeleteTagResponse> {
    const response = await this.tagService.delete(currentUser, token);
    if (!response) {
      throw new BadRequestException();
    }
    return response;
  }
}
