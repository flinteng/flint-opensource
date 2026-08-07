import {
  CrownOutlined,
  CrownTwoTone,
  EditOutlined,
  IdcardOutlined,
} from '@ant-design/icons';
import { deactivateUser } from '@client/DeactivationClient';
import { Feature } from '@shared/features';
import { ISearchResults, IUser, UserMapItem, UserRole } from '@shared/types';
import { otherManagerTokensOf, primaryManagerTokenOf } from '@shared/users';
import { useAuth } from '@web/auth/useAuth';
import { useFeature } from '@web/common/useFeature';
import { useModalConfirm } from '@web/common/useModalConfirm';
import { UserAvatar } from '@web/components/UserAvatar';
import { Column, Row, Spacer } from '@web/components/layout';
import { Text } from '@web/components/text';
import { EditUserModal } from '@web/users/EditUserButton';
import { Button, Table, Tooltip, message } from 'antd';
import { ColumnsType, TablePaginationConfig } from 'antd/lib/table';
import * as React from 'react';
import { Link } from 'react-router-dom';
import styled from 'styled-components';

import { AdminUsersRowActionsMenu } from './AdminUsersRowActionsMenu';
import { SelectManagerModal } from './SelectManagerModal';
import { SelectPrimaryManagerModal } from './SelectPrimaryManagerModal';

interface Props {
  searchResults: ISearchResults<IUser>;
  page: number;
  pageSize: number;
  onPageChange: (newPage: number) => void;
  onChange: () => void;
}

export const AdminUsersTable: React.FC<Props> = ({
  page,
  searchResults,
  pageSize,
  onPageChange,
  onChange,
}) => {
  const { user } = useAuth();
  const { confirm, contextHolder } = useModalConfirm();
  const { booleanValue: allowMultipleManagers } = useFeature(
    Feature.ALLOW_MULTIPLE_MANAGERS,
  );
  const [editUser, setEditUser] = React.useState<IUser>();
  const [editManagerUser, setEditManagerUser] = React.useState<IUser>();
  const [editPrimaryManagerUser, setEditPrimaryManagerUser] =
    React.useState<UserMapItem>();
  const {
    results: users,
    total,
    userMap,
  } = searchResults ?? { results: [], total: 0 };
  const authUser = user;

  const columns: ColumnsType<IUser> = [
    {
      title: 'Person',
      dataIndex: 'name',
      key: 'name',
      width: '10%',
      render: (name, user) => {
        return (
          <Row gap={12}>
            <UserAvatar user={user} />
            <Column>
              <Row>
                <Text
                  style={{
                    whiteSpace: 'nowrap',
                    fontWeight: 500,
                    lineHeight: '20px',
                  }}
                >
                  {name}
                </Text>
                <Spacer size={6} />
              </Row>
              <Text style={{ whiteSpace: 'nowrap' }}>{user.email}</Text>
            </Column>
            <Column>
              {user.role === UserRole.ADMIN && (
                <Tooltip title={`Basic Admin`}>
                  <CrownTwoTone twoToneColor="#777" />
                </Tooltip>
              )}
              {user.role === UserRole.HR_ADMIN && (
                <Tooltip title={`Full Admin`}>
                  <CrownOutlined />
                </Tooltip>
              )}
            </Column>
          </Row>
        );
      },
    },
    {
      title: '',
      key: 'profile',
      align: 'left',
      width: '10%',
      render: (_, user) => {
        return (
          <Row gap={3}>
            {authUser.role === UserRole.HR_ADMIN && (
              <Link to={`/profile/${user.token}`}>
                <Tooltip title={`View profile page`}>
                  <Button type="text">
                    <IdcardOutlined />
                  </Button>
                </Tooltip>
              </Link>
            )}
          </Row>
        );
      },
    },
    {
      title: allowMultipleManagers ? 'Primary Manager' : 'Manager',
      key: 'manager',
      width: allowMultipleManagers ? '20%' : '50%',
      render: (_, user) => {
        const managerToken = primaryManagerTokenOf(user);
        return (
          <Row gap={3}>
            {userMap[managerToken] && (
              <Text style={{ whiteSpace: 'nowrap' }}>
                {userMap[managerToken].name}
              </Text>
            )}
            {!userMap[managerToken] && (
              <Text style={{ whiteSpace: 'nowrap', color: '#ccc' }}>n/a</Text>
            )}
            <Button
              size="small"
              type="text"
              onClick={() => {
                setEditManagerUser(user);
              }}
            >
              <EditOutlined />
            </Button>
          </Row>
        );
      },
    },
  ];

  if (allowMultipleManagers) {
    columns.push({
      title: 'Other Managers',
      key: 'manager',
      width: '40%',
      render: (_, user) => {
        const managerTokens = otherManagerTokensOf(user);
        return managerTokens?.length > 0 ? (
          <Text>
            {managerTokens.map((token) => userMap[token].name).join(', ')}
          </Text>
        ) : (
          ''
        );
      },
    });
  }

  columns.push({
    title: 'Actions',
    key: 'actions',
    align: 'center',
    render: (_, user) => {
      const handleDeactivate = async () => {
        const confirmed = await confirm(
          `This will remove ${user.name} from your organization entirely.`,
        );
        if (!confirmed) {
          return;
        }

        try {
          await deactivateUser(user.token);
          void message.success('User');
          onChange();
        } catch (error) {
          void message.error('Error');
        }
      };

      return (
        <AdminUsersRowActionsMenu
          user={user}
          onEditUser={() => {
            setEditUser(user);
          }}
          onAssignManager={() => {
            setEditManagerUser(user);
          }}
          onDeactivateUser={handleDeactivate}
        />
      );
    },
  });

  const pagination: TablePaginationConfig = {
    total,
    onChange: onPageChange,
    current: page,
    pageSize,
    showSizeChanger: false,
    showTotal: (total) => `${total} users`,
  };

  return (
    <>
      <NoRowHoverTable
        rowKey="token"
        pagination={pagination}
        columns={columns}
        dataSource={users}
      />
      {editPrimaryManagerUser && (
        <SelectPrimaryManagerModal
          onCancel={() => {
            setEditPrimaryManagerUser(null);
          }}
          onSave={() => {
            setEditPrimaryManagerUser(null);
            onChange();
          }}
          userToken={editPrimaryManagerUser.token}
          managers={editPrimaryManagerUser.managerTokens.map(
            (token) => userMap[token],
          )}
        />
      )}
      {editManagerUser && (
        <SelectManagerModal
          onCancel={() => {
            setEditManagerUser(null);
          }}
          onSave={() => {
            onChange();
            setEditManagerUser(null);
          }}
          organizationToken={editManagerUser.organizationToken}
          user={editManagerUser}
          managers={editManagerUser?.managerTokens?.map(
            (token) => userMap[token],
          )}
          omitUserTokens={[editManagerUser.token]}
        />
      )}
      {editUser && (
        <EditUserModal
          open={true}
          user={editUser}
          onChange={() => {
            onChange();
            setEditUser(null);
          }}
          onCancel={() => {
            setEditUser(null);
          }}
        />
      )}

      {contextHolder}
    </>
  );
};

const NoRowHoverTable = styled(Table)`
  tbody tr:hover td {
    background: unset !important;
  }
`;
