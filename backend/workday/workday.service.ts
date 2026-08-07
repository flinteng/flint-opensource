import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  CreateWorkdayFakePayloadRequest,
  CreateWorkdayFakePayloadResponse,
  GetWorkdayFakePayloadResponse,
  IWorkdayFakePayload,
  ListWorkdayFakePayloadResponse,
  UpdateWorkdayFakePayloadRequest,
  UpdateWorkdayFakePayloadResponse,
  WorkdayFakePayloadToken,
  WorkdayReportRow,
  WorkdayUserId,
} from '@shared/workday';
import { IS_PRODUCTION } from '@web/common/const';
import { Repository } from 'typeorm';

import { ApiResult } from './api_result';
import { WorkdayFakePayload } from './workday_fake_payload.entity';

type WorkdayServiceResult<T> = Promise<ApiResult<T, WorkdayServiceError>>;

@Injectable()
export class WorkdayService {
  constructor(
    @InjectRepository(WorkdayFakePayload)
    private readonly repository: Repository<WorkdayFakePayload>,
  ) {}

  async fetch(
    token: WorkdayFakePayloadToken,
  ): Promise<WorkdayReportRow[] | null> {
    const fakePayload = await this.repository.findOneBy({ token });
    if (!fakePayload) {
      return null;
    }

    return JSON.parse(fakePayload.raw) as WorkdayReportRow[];
  }

  async listFakePayloads(): WorkdayServiceResult<ListWorkdayFakePayloadResponse> {
    if (IS_PRODUCTION) {
      return { error: WorkdayServiceError.INVALID_ENVIRONMENT };
    }
    return {
      result: {
        payloads: await this.repository.find(),
      },
    };
  }

  async getFakePayload(
    token: WorkdayFakePayloadToken,
  ): WorkdayServiceResult<GetWorkdayFakePayloadResponse> {
    if (IS_PRODUCTION) {
      return { error: WorkdayServiceError.INVALID_ENVIRONMENT };
    }
    if (!token) {
      return { error: WorkdayServiceError.TOKEN_REQUIRED };
    }
    return {
      result: {
        payload: await this.repository.findOneBy({
          token,
        }),
      },
    };
  }

  async createFakePayload(
    request: CreateWorkdayFakePayloadRequest,
  ): WorkdayServiceResult<CreateWorkdayFakePayloadResponse> {
    if (IS_PRODUCTION) {
      return { error: WorkdayServiceError.INVALID_ENVIRONMENT };
    }

    const { payload } = request;
    const error = validateFakePayload(payload);
    if (error) {
      return { error };
    }

    await this.repository.save({
      ...payload,
      token: WorkdayFakePayload.generateToken(),
    });
    return { result: {} };
  }

  async updateFakePayload(
    token: WorkdayFakePayloadToken,
    request: UpdateWorkdayFakePayloadRequest,
  ): WorkdayServiceResult<UpdateWorkdayFakePayloadResponse> {
    if (IS_PRODUCTION) {
      return { error: WorkdayServiceError.INVALID_ENVIRONMENT };
    }
    if (!token) {
      return { error: WorkdayServiceError.TOKEN_REQUIRED };
    }
    const { payload } = request;
    const error = validateFakePayload(payload);
    if (error) {
      return { error };
    }
    const loadedPayload = await this.repository.findOneBy({ token });
    if (!loadedPayload) {
      return { error: WorkdayServiceError.FAKE_PAYLOAD_NOT_FOUND };
    }

    loadedPayload.name = payload.name;
    loadedPayload.raw = payload.raw;

    await this.repository.save(loadedPayload);
    return { result: { payload: loadedPayload } };
  }

  async deleteFakePayload(
    token: WorkdayFakePayloadToken,
  ): WorkdayServiceResult<any> {
    if (IS_PRODUCTION) {
      return { error: WorkdayServiceError.INVALID_ENVIRONMENT };
    }
    if (!token) {
      return { error: WorkdayServiceError.TOKEN_REQUIRED };
    }
    const payload = await this.repository.findOneBy({
      token,
    });
    if (!payload) {
      return { error: WorkdayServiceError.FAKE_PAYLOAD_NOT_FOUND };
    }
    await this.repository.remove(payload);
    return {
      result: {},
    };
  }
}

export interface IWorkdayFetchResult {
  teams: Map<WorkdayUserId, WorkdayUserId[]>;
  users: Map<WorkdayUserId, WorkdayReportRow>;
}

export enum WorkdayServiceError {
  INVALID_ENVIRONMENT = 'workday.fake_payload.invalid_environment',
  INVALID_JSON = 'workday.fake_payload.invalid_json',
  NAME_REQUIRED = 'workday.fake_payload.name_required',
  TOKEN_REQUIRED = 'workday.fake_payload.token_required',
  FAKE_PAYLOAD_NOT_FOUND = 'workday.fake_payload.not_found',
}

const validateFakePayload = (
  payload: Pick<IWorkdayFakePayload, 'name' | 'raw'>,
): WorkdayServiceError | null => {
  try {
    JSON.parse(payload.raw);
  } catch (error) {
    return WorkdayServiceError.INVALID_JSON;
  }
  if (!payload.name.trim()) {
    return WorkdayServiceError.NAME_REQUIRED;
  }
  return null;
};
