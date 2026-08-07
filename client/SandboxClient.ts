import { CreateSandboxRequest, IOrganization } from '@shared/types';
import { post } from '@web/common/api';

export function createSandbox(request: CreateSandboxRequest) {
  return post<CreateSandboxRequest, IOrganization>(`/sandbox`, request);
}
