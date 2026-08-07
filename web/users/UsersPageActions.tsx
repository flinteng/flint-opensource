import { MenuOutlined } from '@ant-design/icons';
import { OrganizationToken } from '@shared/types';
import { post } from '@web/common/api';
import { useModalConfirm } from '@web/common/useModalConfirm';
import { Row } from '@web/components/layout';
import { Text } from '@web/components/typography';
import { Dropdown, MenuProps } from 'antd';
import * as React from 'react';
import styled from 'styled-components';

import { AddUserModal } from './AddUserModal';

export const UsersPageActions: React.FC<{
  organizationToken: OrganizationToken;
  onChange: () => void;
}> = ({ organizationToken, onChange }) => {
  const [showAddUser, setShowAddUser] = React.useState(false);
  const { confirmThenDo, contextHolder } = useModalConfirm();

  const items: MenuProps['items'] = [
    {
      key: 'add-user',
      label: <ItemLabel>Add user</ItemLabel>,
      onClick: () => {
        setShowAddUser(true);
      },
    },
    {
      key: 'sync-users',
      label: <ItemLabel>Sync Slack users</ItemLabel>,
      onClick: confirmThenDo(
        'Do you wish to synchronize users from Slack?',
        async () => {
          await post(`/user-syncing/${organizationToken}/sync/users`);
          onChange();
        },
      ),
    },
  ].filter((item) => item !== null);

  return (
    <>
      <Dropdown menu={{ items }} trigger={['click']}>
        <Row gap={6} style={{ cursor: 'pointer' }}>
          <Text>Actions</Text>
          <MenuOutlined />
        </Row>
      </Dropdown>
      {contextHolder}
      {showAddUser && (
        <AddUserModal
          open={true}
          organizationToken={organizationToken}
          onAdd={onChange}
          onCancel={() => {
            setShowAddUser(false);
          }}
        />
      )}
    </>
  );
};

const ItemLabel = styled(Text)`
  line-height: 40px;
`;
