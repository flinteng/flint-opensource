import {
  MenuOutlined,
  SearchOutlined,
  UserAddOutlined,
} from '@ant-design/icons';
import { Feature } from '@shared/features';
import { GetSlackAccessResponse } from '@shared/slack';
import { useAuth } from '@web/auth/useAuth';
import { useApi } from '@web/common/useApi';
import { useFeature } from '@web/common/useFeature';
import { GrowingSpacer, Row } from '@web/components/layout';
import { Text } from '@web/components/typography';
import { Button, Dropdown, Input, MenuProps } from 'antd';
import { debounce } from 'lodash';
import * as React from 'react';
import styled from 'styled-components';

import { AdminAddUserModal } from './AdminAddUserModal';
import { AdminAddUsersFromSlackModal } from './AdminAddUsersFromSlackModal';

interface PageExtrasProps {
  searchQuery: string;
  onSearchQueryChanged: (newSearchQuery: string) => void;
  onChange: () => void;
}

export const AdminUsersPageExtras: React.FC<PageExtrasProps> = ({
  searchQuery: initialSearchQuery,
  onSearchQueryChanged,
  onChange,
}) => {
  const { user: currentUser } = useAuth();
  const { booleanValue: adminUserAddEnabled } = useFeature(
    Feature.ADMIN_USER_ADD,
  );
  const { data: slackAccessResponse } = useApi<GetSlackAccessResponse>(
    `/slack/${currentUser.organizationToken}/access`,
  );
  const slackAccess = slackAccessResponse?.slackAccess;

  const [showAdd, setShowAdd] = React.useState(false);
  const [showAddFromSlack, setShowAddFromSlack] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState(initialSearchQuery);
  const triggerQueryChange = React.useCallback(
    debounce(onSearchQueryChanged, 400),
    [onSearchQueryChanged],
  );

  const handleSearchQueryChanged = (newSearchQuery: string) => {
    setSearchQuery(newSearchQuery);
    triggerQueryChange(newSearchQuery);
  };

  const ItemLabel = styled(Text)`
    line-height: 40px;
  `;

  const items: MenuProps['items'] = [
    {
      key: 'export-users',
      label: (
        <a
          href={`${process.env.API_ROOT ?? ''}/api/users/export/list`}
          target="_blank"
          rel="noreferrer"
        >
          <ItemLabel>Export User List</ItemLabel>
        </a>
      ),
    },
  ];

  return (
    <Row gap={6} style={{ justifyContent: 'flex-start' }}>
      <Input
        style={{ width: 300 }}
        placeholder="Search users"
        prefix={<SearchOutlined />}
        value={searchQuery}
        onChange={(e) => handleSearchQueryChanged(e.currentTarget.value)}
        allowClear
      />
      <GrowingSpacer />
      {(adminUserAddEnabled || !slackAccess) && (
        <Button
          type="primary"
          onClick={() => {
            setShowAdd(true);
          }}
        >
          <UserAddOutlined /> Add User
        </Button>
      )}
      {slackAccess && (
        <Button
          type="primary"
          onClick={() => {
            setShowAddFromSlack(true);
          }}
        >
          <UserAddOutlined /> Add User
        </Button>
      )}
      <Dropdown menu={{ items }} trigger={['click']}>
        <Button>
          <MenuOutlined />
        </Button>
      </Dropdown>
      {showAdd && (
        <AdminAddUserModal
          onCancel={() => {
            setShowAdd(false);
          }}
          onAdd={() => {
            onChange();
            setShowAdd(false);
          }}
        />
      )}
      {showAddFromSlack && (
        <AdminAddUsersFromSlackModal
          onCancel={() => {
            setShowAddFromSlack(false);
          }}
          onAdd={() => {
            onChange();
            setShowAddFromSlack(false);
          }}
        />
      )}
    </Row>
  );
};
