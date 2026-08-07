import { IOrganization, IUser } from '@shared/types';

export const internalMetaLinks = ({
  user,
  organization,
}: { user?: Partial<IUser>; organization?: Partial<IOrganization> } = {}) => {
  const organizationLink = organization
    ? `<${process.env.FLINT_WEB_URL}/organizations/${organization.token}|${
        organization.name ?? organization.token
      }>`
    : undefined;
  const userLink = user
    ? `<${process.env.FLINT_WEB_URL}/organizations/${
        user.organizationToken
      }/users/${user.token}|${user.name ?? user.token}>`
    : undefined;
  return [organizationLink, userLink].filter((link) => !!link).join(',');
};
