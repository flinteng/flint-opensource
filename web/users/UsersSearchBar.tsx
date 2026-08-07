import { SearchOutlined } from '@ant-design/icons';
import {
  ENROLLED_CUSTOMER_USER_ROLES,
  INACTIVE_USER_ROLES,
  UserRole,
  UserRoleLabels,
} from '@shared/types';
import { Row } from '@web/components/layout';
import { Input, Select } from 'antd';
import { debounce } from 'lodash';
import * as React from 'react';

interface PageExtrasProps {
  roleFilter: string;
  onRoleFilterChanged: (newRolesFilter: string) => void;
  searchQuery: string;
  onSearchQueryChanged: (newSearchQuery: string) => void;
}

export const UsersSearchBar: React.FC<PageExtrasProps> = ({
  roleFilter,
  onRoleFilterChanged,
  searchQuery: initialSearchQuery,
  onSearchQueryChanged,
}) => {
  const [searchQuery, setSearchQuery] = React.useState(initialSearchQuery);
  const triggerQueryChange = React.useCallback(
    debounce(onSearchQueryChanged, 400),
    [onSearchQueryChanged],
  );

  const handleSearchQueryChanged = (newSearchQuery: string) => {
    setSearchQuery(newSearchQuery);
    triggerQueryChange(newSearchQuery);
  };

  return (
    <Row gap={6}>
      <SelectUserRoles role={roleFilter} onRoleChanged={onRoleFilterChanged} />
      <Input
        style={{ minWidth: '150px' }}
        placeholder="Search users"
        prefix={<SearchOutlined />}
        value={searchQuery}
        onChange={(e) => handleSearchQueryChanged(e.currentTarget.value)}
        allowClear
      />
    </Row>
  );
};

interface SelectUserRolesProps {
  role: string;
  onRoleChanged: (newRole: string) => void;
}
const SelectUserRoles: React.FC<SelectUserRolesProps> = ({
  role,
  onRoleChanged,
}) => {
  const roleOptions = [
    {
      label: 'All Users',
      value: 'ALL',
    },
    ...[
      ...ENROLLED_CUSTOMER_USER_ROLES,
      UserRole.EMPLOYEE,
      ...INACTIVE_USER_ROLES,
    ].map((role) => ({
      value: role,
      label: UserRoleLabels[role],
    })),
  ];
  return (
    <Select
      defaultValue={role ?? 'ALL'}
      onChange={onRoleChanged}
      style={{ minWidth: '125px' }}
      options={roleOptions}
      filterOption={(search, option) =>
        option.label.toLowerCase().includes(search.toLowerCase())
      }
    />
  );
};
