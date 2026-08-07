import { OrganizationToken } from '@shared/types';
import { PageContent } from '@web/app/Page';
import { PageHeader } from '@web/components/PageHeader';
import * as React from 'react';
import { useParams } from 'react-router-dom';

import { NotificationsTable } from './NotificationsTable';

export const NotificationsPage: React.FC = () => {
  const { organizationToken } = useParams<{
    organizationToken: OrganizationToken;
  }>();

  return (
    <PageContent>
      <PageHeader
        title="Notifications"
        primaryAction={{
          label: 'Manage Notification Templates',
          linkTo: 'templates',
        }}
      />
      <NotificationsTable organizationToken={organizationToken} />
    </PageContent>
  );
};
