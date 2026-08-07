import { OrganizationToken } from '@shared/types';
import { PageContent } from '@web/app/Page';
import { PageHeader } from '@web/components/PageHeader';
import { Pane } from '@web/components/Pane';
import { Column } from '@web/components/layout';
import * as React from 'react';
import { useParams } from 'react-router-dom';

import { GithubMemberTable } from './GithubMembersTable';
import { GithubTabs } from './GithubTabs';

export const GithubMembersPage: React.FC = () => {
  const { organizationToken } = useParams<{
    organizationToken: OrganizationToken;
  }>();

  return (
    <PageContent>
      <PageHeader title={'Github'} />
      <Column>
        <GithubTabs />
        <Pane>
          <GithubMemberTable organizationToken={organizationToken} />
        </Pane>
      </Column>
    </PageContent>
  );
};
