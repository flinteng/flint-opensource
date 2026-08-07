import {
  AddEnrolledManagerRequest,
  AddEnrolledManagerResponse,
  CreateNextReflectionEventResponse,
  GetReflectionConfigurationResponse,
  ReflectionScheduleEventToken,
  SendReflectionDraftsResponse,
  SendReflectionTasksResponse,
  SetReflectionsEnabledRequest,
  SetReflectionsEnabledResponse,
  UpdateScheduledEventRequest,
  UpdateScheduledEventResponse,
} from '@shared/reflections';
import { UserToken } from '@shared/types';
import { del, get, post, put } from '@web/common/api';
import { useApi } from '@web/common/useApi';
import { stringifyUrl } from 'query-string/base';

export function useGet() {
  const url = stringifyUrl({
    url: `/reflection-configuration`,
    query: {},
  });

  return useApi<GetReflectionConfigurationResponse>(url);
}

export function getter() {
  const url = stringifyUrl({
    url: `/reflection-configuration`,
    query: {},
  });

  return get<GetReflectionConfigurationResponse>(url);
}

export function setReflectionsEnabled(request: SetReflectionsEnabledRequest) {
  return put<SetReflectionsEnabledRequest, SetReflectionsEnabledResponse>(
    `/reflection-configuration`,
    request,
  );
}

export function addEnrolledManager(request: AddEnrolledManagerRequest) {
  return post<AddEnrolledManagerRequest, AddEnrolledManagerResponse>(
    `/reflection-configuration/enrollment`,
    request,
  );
}

export function removeEnrolledManager(userToken: UserToken) {
  return del(`/reflection-configuration/enrollment/${userToken}`);
}

export function createNextReflection() {
  return post<{}, CreateNextReflectionEventResponse>(
    `/reflection-configuration/event/create`,
  );
}

export function updateScheduledEvent(
  token: ReflectionScheduleEventToken,
  request: UpdateScheduledEventRequest,
) {
  return put<UpdateScheduledEventRequest, UpdateScheduledEventResponse>(
    `/reflection-configuration/event/${token}`,
    request,
  );
}

export function deleteEvent(token: ReflectionScheduleEventToken) {
  return del(`/reflection-configuration/event/${token}`);
}

export function useReconcileReflectionSchedule() {
  const url = stringifyUrl({
    url: `/reflection-configuration/reconcile`,
    query: {},
  });

  return useApi<void>(url);
}

export function reconcileReflectionSchedule() {
  const url = stringifyUrl({
    url: `/reflection-configuration/reconcile`,
    query: {},
  });

  return get<void>(url);
}

export function sendDraft(token: ReflectionScheduleEventToken) {
  return post<{}, SendReflectionDraftsResponse>(
    `/reflection-configuration/send-drafts/${token}`,
  );
}

export function sendTasks(token: ReflectionScheduleEventToken) {
  return post<{}, SendReflectionTasksResponse>(
    `/reflection-configuration/send-tasks/${token}`,
  );
}

export function useSendReflectionNow(
  managerToken: UserToken,
  startDateStr?: string,
  endDateStr?: string,
) {
  const url = stringifyUrl({
    url: `/reflection-configuration/send-now`,
    query: {
      managerToken: managerToken,
      start: startDateStr,
      end: endDateStr,
    },
  });

  return useApi<void>(url);
}

export function sendReflectionNow(
  managerToken: UserToken,
  startDateStr?: string,
  endDateStr?: string,
) {
  const url = stringifyUrl({
    url: `/reflection-configuration/send-now`,
    query: {
      managerToken: managerToken,
      start: startDateStr,
      end: endDateStr,
    },
  });

  return get<void>(url);
}
