export type TagGroupToken = `tgg_${string}`;

export function isTagGroupToken(token: string): token is TagGroupToken {
  return !!token?.startsWith('tgg');
}

export interface ITagGroup {
  token: TagGroupToken;
  name: string;
  tags: ITag[];
}

export type TagToken = `tg_${string}`;

export function isTagToken(token: string): token is TagToken {
  return !!token?.startsWith('tg_');
}

export interface ITag {
  token: TagToken;
  label: string;
  description: string;
  position: number;
  createdDate: Date;
}

export interface ListTagGroupsResponse {
  groups: ITagGroup[];
}

export interface CreateTagGroupRequest {
  name: string;
}

export interface CreateTagGroupResponse {
  group: ITagGroup;
}

export interface CreateTagRequest {
  groupToken: TagGroupToken;
  name: string;
  description: string;
}

// eslint-disable-next-line @typescript-eslint/no-empty-interface
export interface CreateTagResponse {}

export interface GetTagGroupResponse {
  group: ITagGroup;
}

export interface UpdateTagGroupRequest {
  name: string;
}

export interface UpdateTagGroupResponse {
  group: ITagGroup;
}

export interface UpdateTagRequest {
  token: TagToken;
  name: string;
  description: string;
}

export interface UpdateTagResponse {
  tag: ITag;
}

// eslint-disable-next-line @typescript-eslint/no-empty-interface
export interface DeleteTagResponse {}
