import { SearchUrlParams } from '@shared/createSearchUrl';
import {
  IOrganization,
  ISearchResults,
  IUser,
  OrganizationToken,
  UserRole,
} from '@shared/types';
import { PageContent } from '@web/app/Page';
import { useAuth } from '@web/auth/useAuth';
import { ServerResponseError, post } from '@web/common/api';
import { useApi } from '@web/common/useApi';
import { PageHeader } from '@web/components/PageHeader';
import { GrowingSpacer, Row, Spacer } from '@web/components/layout';
import { message } from 'antd';
import { debounce, pickBy } from 'lodash';
import * as React from 'react';
import { useParams, useSearchParams } from 'react-router-dom';

import { UsersPageActions } from './UsersPageActions';
import { UsersSearchBar } from './UsersSearchBar';
import { UsersTable } from './UsersTable';

const PAGE_SIZE = 10;
const ALL_ROLE_FILTER = 'ALL';

const UsersPage: React.FC = () => {
  const { isSuper, isOperations } = useAuth();
  const [searchResults, setSearchResults] =
    React.useState<ISearchResults<IUser>>(null);
  const [error, setError] = React.useState<ServerResponseError>(null);
  const { organizationToken } = useParams<{
    organizationToken: OrganizationToken;
  }>();
  const { data: organization } = useApi<IOrganization>(
    organizationToken ? `/organizations/${organizationToken}` : null,
  );
  const [searchParams, setSearchParams] = useSearchParams({
    page: '1',
    role: ALL_ROLE_FILTER,
  });
  const params = pickBy({
    page: searchParams.get('page'),
    role: searchParams.get('role'),
    query: searchParams.get('query'),
  });
  const page = parseInt(params.page ?? '1');
  const role = params.role ?? UserRole.ENROLLED;
  const query = params.query ?? '';

  const searchUsers = async () => {
    try {
      const results = await post<SearchUrlParams, ISearchResults<IUser>>(
        '/users/search',
        {
          skip: (page - 1) * PAGE_SIZE,
          limit: PAGE_SIZE,
          organization: organizationToken,
          search: query,
          role: role === ALL_ROLE_FILTER ? undefined : (role as any),
        },
      );
      setSearchResults(results);
    } catch (error) {
      setError(error);
    }
  };
  React.useEffect(() => {
    void searchUsers();
  }, [query, organizationToken, role, page]);

  const handleChange = () => {
    void searchUsers();
  };

  if (error) {
    void message.error('Failed to load users');
    setError(null);
  }

  const handlePageChange = (newPage: number) => {
    setSearchParams({ ...params, page: `${newPage}` });
  };
  const handleRoleFilterChanged = (newRole: string) => {
    setSearchParams({ ...params, role: newRole, page: '1' });
  };
  const handleSearchQueryChanged = debounce((newQuery: string) => {
    const newParams = pickBy({ ...params, query: `${newQuery}`, page: '1' });
    setSearchParams(newParams);
  }, 300);

  return (
    <PageContent>
      <PageHeader title="Users" />
      <Row gap={12}>
        <UsersSearchBar
          roleFilter={role}
          onRoleFilterChanged={handleRoleFilterChanged}
          searchQuery={query}
          onSearchQueryChanged={handleSearchQueryChanged}
        />
        <GrowingSpacer />
        <UsersPageActions
          organizationToken={organizationToken}
          onChange={handleChange}
        />
      </Row>
      <Spacer />
      <UsersTable
        searchResults={searchResults}
        page={page}
        pageSize={PAGE_SIZE}
        onPageChange={handlePageChange}
        onChange={handleChange}
        sandboxMode={organization?.sandboxMode}
        allowImpersonate={
          isSuper ||
          (isOperations &&
            (organization?.sandboxMode || organization?.opsCanImpersonate))
        }
      />
    </PageContent>
  );
};

export default UsersPage;
