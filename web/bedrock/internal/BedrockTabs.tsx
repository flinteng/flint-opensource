import { OrganizationToken } from '@shared/types';
import { TabLink, Tabs } from '@web/components/Tabs';
import React from 'react';
import { useParams } from 'react-router-dom';

export const BedrockTabs: React.FC = () => {
  const { organizationToken } = useParams<{
    organizationToken: OrganizationToken;
  }>();
  return (
    <Tabs>
      <TabLink to={`/organizations/${organizationToken}/scribe/batches`}>
        Batches
      </TabLink>
      <TabLink to={`/organizations/${organizationToken}/scribe/config`}>
        Config
      </TabLink>
      <TabLink to={`/organizations/${organizationToken}/scribe/debug`}>
        Debug
      </TabLink>
    </Tabs>
  );
};
