import { useOrganizationAdmins } from '@client/UsersClient';
import { formatDate } from '@shared/formatDate';
import { GetSlackAccessResponse } from '@shared/slack';
import { IOrganization, OrganizationToken } from '@shared/types';
import { PageContent } from '@web/app/Page';
import { useOrganizationFilter } from '@web/app/organizationFilter';
import { useApi } from '@web/common/useApi';
import { ImpersonateButton } from '@web/components/ImpersonateButton';
import { PageHeader } from '@web/components/PageHeader';
import { Pane } from '@web/components/Pane';
import { StopPropagation } from '@web/components/StopPropagation';
import { UserAvatar } from '@web/components/UserAvatar';
import {
  Column,
  GrowingSpacer,
  Row,
  Spacer,
  WrapRow,
} from '@web/components/layout';
import { Text } from '@web/components/text';
import { Skeleton, Typography } from 'antd';
import * as React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import styled from 'styled-components';

import { EditOrganizationForm } from './EditOrganizationForm';
import { OrganizationFeatureFlags } from './OrganizationFeatureFlags';
import { OrganizationMenu } from './OrganizationMenu';

const OrganizationPage: React.FC = () => {
  const navigate = useNavigate();
  const { setOrganizationTokenFilter } = useOrganizationFilter();
  const { organizationToken } = useParams<{
    organizationToken: OrganizationToken;
  }>();
  const { data: organization, mutate: refreshOrganization } =
    useApi<IOrganization>(`/organizations/${organizationToken}`);
  const { data: slackAccessResponse, mutate: refreshSlackAccess } =
    useApi<GetSlackAccessResponse>(`/slack/${organizationToken}/access`);
  const slackAccess = slackAccessResponse?.slackAccess;
  if (!organization) {
    return null;
  }

  const handleDelete = () => {
    setOrganizationTokenFilter(null);
    navigate('/redirect');
  };

  return (
    <PageContent>
      <PageHeader
        title={
          <Row gap={24}>
            {organization.name}{' '}
            <OrganizationMenu
              organization={organization}
              slackAccess={slackAccess}
              onOrganizationUpdate={refreshOrganization}
              onSlackAccessUpdate={refreshSlackAccess}
              onDelete={handleDelete}
            />
          </Row>
        }
      />
      <Spacer size={20} />
      <Column gap={24}>
        <Pane>
          <Row style={{ alignItems: 'flex-start' }}>
            <Column gap={12}>
              <Row gap={12}>
                <Text style={{ width: 160, fontWeight: 'bold' }}>
                  Slack Installed Date
                </Text>
                <Text>
                  {slackAccess ? formatDate(slackAccess.updatedDate) : 'n/a'}
                </Text>
              </Row>
              <Row gap={12}>
                <Text style={{ width: 160, fontWeight: 'bold' }}>
                  Activation Date
                </Text>
                <Text>
                  {organization.activationDate
                    ? formatDate(organization.activationDate)
                    : 'n/a'}
                </Text>
              </Row>
              <OrganizationAdmins organizationToken={organizationToken} />
            </Column>
            <GrowingSpacer />
          </Row>
        </Pane>
        <Pane>
          <EditOrganizationForm
            organization={organization}
            slackAccess={slackAccess}
            onUpdate={refreshOrganization}
          />
        </Pane>
        <Column gap={10}>
          <Typography.Title level={5} style={{ fontWeight: 400 }}>
            Feature flags
          </Typography.Title>
          <Pane>
            <OrganizationFeatureFlags organization={organization} />
          </Pane>
        </Column>
      </Column>
    </PageContent>
  );
};

export default OrganizationPage;

const OrganizationAdmins: React.FC<{
  organizationToken: OrganizationToken;
}> = ({ organizationToken }) => {
  const { data: admins } = useOrganizationAdmins(organizationToken);

  return (
    <Row gap={12}>
      <Text style={{ width: 160, fontWeight: 'bold' }}>Admins</Text>
      <WrapRow gap={6}>
        {!admins ? (
          <Skeleton />
        ) : (
          admins.map((admin) => (
            <AdminLink
              key={admin.token}
              to={`/organizations/${organizationToken}/users/${admin.token}/activity`}
            >
              <Row gap={6}>
                <UserAvatar user={admin} size={20} /> <Text>{admin.name}</Text>
                <StopPropagation>
                  <ImpersonateButton
                    style={{ padding: '0 6px 0 6px', margin: '0 0 0 -4px' }}
                    userToken={admin.token}
                    hideLabel
                  />
                </StopPropagation>
              </Row>
            </AdminLink>
          ))
        )}
      </WrapRow>
    </Row>
  );
};

const AdminLink = styled(Link)`
  display: flex;
  justify-content: center;
  align-items: center;
  border: 1px solid #aaa;
  height: 32px;
  border-radius: 16px;
  padding: 0 6px 0 6px;

  &:hover {
    background: #eee;
  }
`;
