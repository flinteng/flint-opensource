import {
  CreateWorkdayFakePayloadRequest,
  CreateWorkdayFakePayloadResponse,
  GetWorkdayFakePayloadResponse,
  ListWorkdayFakePayloadResponse,
  UpdateWorkdayFakePayloadRequest,
  UpdateWorkdayFakePayloadResponse,
  WorkdayFakePayloadToken,
} from '@shared/workday';
import { del, get, patch, post } from '@web/common/api';
import { useApi } from '@web/common/useApi';
import { stringifyUrl } from 'query-string/base';

export function useListFakePayloads() {
  const url = stringifyUrl({
    url: `/workday/payloads`,
    query: {},
  });

  return useApi<ListWorkdayFakePayloadResponse>(url);
}

export function listFakePayloads() {
  const url = stringifyUrl({
    url: `/workday/payloads`,
    query: {},
  });

  return get<ListWorkdayFakePayloadResponse>(url);
}

export function useGetFakePayload(token: WorkdayFakePayloadToken) {
  const url = stringifyUrl({
    url: `/workday/payloads/${token}`,
    query: {},
  });

  return useApi<GetWorkdayFakePayloadResponse>(url);
}

export function getFakePayload(token: WorkdayFakePayloadToken) {
  const url = stringifyUrl({
    url: `/workday/payloads/${token}`,
    query: {},
  });

  return get<GetWorkdayFakePayloadResponse>(url);
}

export function createFakePayload(request: CreateWorkdayFakePayloadRequest) {
  return post<
    CreateWorkdayFakePayloadRequest,
    CreateWorkdayFakePayloadResponse
  >(`/workday/payloads`, request);
}

export function updateFakePayload(
  token: WorkdayFakePayloadToken,
  request: UpdateWorkdayFakePayloadRequest,
) {
  return patch<
    UpdateWorkdayFakePayloadRequest,
    UpdateWorkdayFakePayloadResponse
  >(`/workday/payloads/${token}`, request);
}

export function deleteFakePayload(token: WorkdayFakePayloadToken) {
  return del(`/workday/payloads/${token}`);
}
