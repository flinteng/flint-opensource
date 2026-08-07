import { Roles } from '@backend/auth/roles.decorator';
import { RolesGuard } from '@backend/auth/roles.guard';
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { exhaustiveCheck } from '@shared/exhaustiveCheck';
import { FLINT_INTERNAL_USER_ROLES } from '@shared/types';
import {
  CreateWorkdayFakePayloadRequest,
  CreateWorkdayFakePayloadResponse,
  GetWorkdayFakePayloadResponse,
  ListWorkdayFakePayloadResponse,
  UpdateWorkdayFakePayloadRequest,
  UpdateWorkdayFakePayloadResponse,
  WorkdayFakePayloadToken,
} from '@shared/workday';

import { WorkdayService, WorkdayServiceError } from './workday.service';

@Controller('workday')
@UseGuards(RolesGuard)
@Roles(...FLINT_INTERNAL_USER_ROLES)
export class WorkdayInternalController {
  constructor(private readonly workdayService: WorkdayService) {}

  @Get('payloads')
  async listFakePayloads(): Promise<ListWorkdayFakePayloadResponse> {
    const { result, error } = await this.workdayService.listFakePayloads();
    if (result) {
      return result;
    }
    handleError(error);
  }

  @Get('payloads/:token')
  async getFakePayload(
    @Param('token') token: WorkdayFakePayloadToken,
  ): Promise<GetWorkdayFakePayloadResponse> {
    const { result, error } = await this.workdayService.getFakePayload(token);
    if (result) {
      return result;
    }
    handleError(error);
  }

  @Post('payloads')
  async createFakePayload(
    @Body() request: CreateWorkdayFakePayloadRequest,
  ): Promise<CreateWorkdayFakePayloadResponse> {
    const { result, error } = await this.workdayService.createFakePayload(
      request,
    );
    if (result) {
      return result;
    }
    handleError(error);
  }

  @Patch('payloads/:token')
  async updateFakePayload(
    @Param('token') token: WorkdayFakePayloadToken,
    @Body() request: UpdateWorkdayFakePayloadRequest,
  ): Promise<UpdateWorkdayFakePayloadResponse> {
    const { result, error } = await this.workdayService.updateFakePayload(
      token,
      request,
    );
    if (result) {
      return result;
    }
    handleError(error);
  }

  @Delete('payloads/:token')
  async deleteFakePayload(
    @Param('token') token: WorkdayFakePayloadToken,
  ): Promise<GetWorkdayFakePayloadResponse> {
    const { result, error } = await this.workdayService.deleteFakePayload(
      token,
    );
    if (result) {
      return result;
    }
    handleError(error);
  }
}

const handleError = (error: WorkdayServiceError) => {
  switch (error) {
    case WorkdayServiceError.INVALID_ENVIRONMENT:
    case WorkdayServiceError.FAKE_PAYLOAD_NOT_FOUND:
      throw new NotFoundException();
    case WorkdayServiceError.NAME_REQUIRED:
    case WorkdayServiceError.INVALID_JSON:
    case WorkdayServiceError.TOKEN_REQUIRED:
      throw new BadRequestException();
    default:
      exhaustiveCheck(error);
  }
};
