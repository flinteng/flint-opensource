import { generateToken } from '@backend/common/generateToken';

import { IUser, OrganizationToken } from './types';

export type GroupToken = `gp_${string}`;
export interface IGroup {
  token: GroupToken;
  includedUsers: IUser[];
  organizationToken: OrganizationToken;
  createdDate: Date;
  updatedDate: Date;
  deletedDate?: Date;
}
export const generateGroupToken = generateToken<GroupToken>('gp_');
export function isGroupToken(token: string | undefined): token is GroupToken {
  return !!token?.startsWith('gp_');
}
