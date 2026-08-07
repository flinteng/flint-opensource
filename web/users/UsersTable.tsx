import {
  CopyOutlined,
  EditOutlined,
  LineChartOutlined,
  MailOutlined,
} from '@ant-design/icons';
import { ISearchResults, IUser, UserToken } from '@shared/types';
import { primaryManagerTokenOf } from '@shared/users';
import { post } from '@web/common/api';
import { ImpersonateButton } from '@web/components/ImpersonateButton';
import { UserAvatar } from '@web/components/UserAvatar';
import { Text } from '@web/components/typography';
import { Button, Table, Tooltip, message } from 'antd';
import { ColumnsType, TablePaginationConfig } from 'antd/lib/table';
import { filter } from 'lodash';
import * as React from 'react';
import { CopyToClipboard } from 'react-copy-to-clipboard';
import { Link } from 'react-router-dom';

import { StopPropagation } from '../components/StopPropagation';
import { Row } from '../components/layout';
import { EditUserRoleButton } from './EditUserRoleButton';
import { UserRoleTag } from './UserRoleTag';

interface Props {
  searchResults: ISearchResults<IUser>;
  page: number;
  pageSize: number;
  onPageChange: (newPage: number) => void;
  onChange: () => void;
  sandboxMode?: boolean;
  allowImpersonate: boolean;
}

export const UsersTable: React.FC<Props> = ({
  page,
  searchResults,
  pageSize,
  onPageChange,
  onChange,
  sandboxMode,
  allowImpersonate = false,
}) => {
  const {
    results: users,
    total,
    userMap,
  } = searchResults ?? { results: [], total: 0 };

  const handleSandboxInviteClick = async (userToken: UserToken) => {
    const email = prompt(
      'What email would you like to send a sandbox invite to?',
    );
    if (!email) {
      return;
    }

    try {
      await post(`/notifications/sandbox-invite`, { userToken, email });
      void message.success('Sent sandbox invite');
    } catch (error) {
      void message.error('Failed to send sandbox invite');
    }
  };

  const columns: ColumnsType<IUser> = filter([
    {
      dataIndex: 'slackImageUrl',
      key: 'slackImageUrl',
      render(_, user) {
        return <UserAvatar user={user} />;
      },
    },
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
      render: (name) => <CopyText text={name} />,
    },
    allowImpersonate
      ? {
          title: '',
          key: 'impersonate',
          render: (name, user) => {
            return (
              <StopPropagation>
                <ImpersonateButton userToken={user.token} hideLabel />
              </StopPropagation>
            );
          },
        }
      : null,
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
      render: (email) => <CopyText text={email} />,
    },
    {
      title: 'Manager',
      key: 'manager',
      render: (_, user) => {
        const managerToken = primaryManagerTokenOf(user);
        return managerToken ? userMap[managerToken].name : '';
      },
    },
    {
      title: 'Role',
      key: 'role',
      dataIndex: 'role',
      render: (_, user: IUser) => {
        return (
          <Row>
            <UserRoleTag role={user.role} />
            <StopPropagation>
              <EditUserRoleButton onChange={onChange} user={user} />
            </StopPropagation>
          </Row>
        );
      },
    },
    {
      title: 'Slack',
      key: 'slackId',
      dataIndex: 'slackId',
    },
    {
      key: 'actions',
      render: (_, user: IUser) => {
        return (
          <Row style={{ justifyContent: 'flex-end' }}>
            <Tooltip title="View activity">
              <Link to={`${user.token}/activity`}>
                <Button title="View activity" type="text">
                  <LineChartOutlined />
                </Button>
              </Link>
            </Tooltip>
            <Tooltip title="Edit this user">
              <Link to={user.token}>
                <Button title="Edit user" type="text">
                  <EditOutlined />
                </Button>
              </Link>
            </Tooltip>
            {sandboxMode && (
              <Tooltip title="Send sandbox invite with a login token for this user">
                <Button
                  onClick={() => {
                    void handleSandboxInviteClick(user.token);
                  }}
                  type="text"
                >
                  <MailOutlined />
                </Button>
              </Tooltip>
            )}
          </Row>
        );
      },
    },
  ]);

  const pagination: TablePaginationConfig = {
    total,
    onChange: onPageChange,
    current: page,
    pageSize,
    showSizeChanger: false,
    showTotal: (total) => `${total} users`,
  };

  return (
    <Table
      rowKey="token"
      pagination={pagination}
      columns={columns}
      dataSource={users}
    />
  );
};

const CopyText: React.FC<{ text: string }> = ({ text }) => (
  <CopyToClipboard
    text={text}
    onCopy={() => {
      void message.success('Copied!');
    }}
  >
    <Row gap={6} style={{ cursor: 'pointer' }}>
      <Text>{text}</Text>
      <CopyOutlined style={{ color: '#666', fontSize: 12 }} />
    </Row>
  </CopyToClipboard>
);
