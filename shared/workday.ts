export interface CreateWorkdayFakePayloadRequest {
  payload: Pick<IWorkdayFakePayload, 'name' | 'raw'>;
}

// eslint-disable-next-line @typescript-eslint/no-empty-interface
export interface CreateWorkdayFakePayloadResponse {}

export interface UpdateWorkdayFakePayloadRequest {
  payload: Pick<IWorkdayFakePayload, 'name' | 'raw'>;
}

export interface UpdateWorkdayFakePayloadResponse {
  payload: IWorkdayFakePayload;
}

export interface ListWorkdayFakePayloadResponse {
  payloads: IWorkdayFakePayload[];
}

export interface GetWorkdayFakePayloadResponse {
  payload: IWorkdayFakePayload;
}

export interface IWorkdayFakePayload {
  token: WorkdayFakePayloadToken;
  name: string;
  raw: string;
  createdDate: Date | string;
}

export type WorkdayFakePayloadToken = `wfp_${string}`;
export interface WorkdayReportRow {
  user_id: WorkdayUserId;
  first_name: string;
  last_name?: string;
  email: string;
  active: boolean;
  // Manager ID.
  super_ref?: WorkdayUserId;
}
export type WorkdayUserId = string;
