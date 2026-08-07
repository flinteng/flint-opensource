import { UserRole, UserRoleLabels } from '@shared/types';
import { useAuth } from '@web/auth/useAuth';
import { Select } from 'antd';
import { sortBy } from 'lodash';
import * as React from 'react';

export const SelectRole: React.FC<{
  value?: UserRole;
  onChange?: (newValue: UserRole) => void;
  disabled?: boolean;
}> = ({ value, onChange, disabled }) => {
  const { isSuper, isOperations } = useAuth();
  const roleOptions = sortBy(
    Object.values(UserRole),
    (role) => UserRoleLabels[role],
  ).filter((role) => {
    if (isSuper) {
      return true;
    }
    if (isOperations) {
      return role !== UserRole.SUPER;
    }
    return ![
      UserRole.OPERATIONS,
      UserRole.SUPER,
      UserRole.ADMIN,
      UserRole.HR_ADMIN,
    ].includes(role);
  });

  return (
    <Select disabled={disabled} value={value} onChange={onChange}>
      {roleOptions.map((role) => (
        <Select.Option key={role} value={role}>
          {UserRoleLabels[role]}
        </Select.Option>
      ))}
    </Select>
  );
};
