import { IEntity, IUser, OrganizationToken, UserToken } from './types';

export interface IComment extends IEntity {
  token: string;
  organizationToken: OrganizationToken;
  authorToken: UserToken;
  author: IUser;
  entityToken: string;
  text: string;
}
