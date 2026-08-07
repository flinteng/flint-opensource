import { useTeamPickerManagers } from '@client/TeamClient';
import { UserMapItem, UserToken } from '@shared/types';
import { useAuth } from '@web/auth/useAuth';
import { UserPicker } from '@web/components/UserPicker';
import { uniqBy } from 'lodash';
import * as React from 'react';
import { useParams } from 'react-router-dom';

export const TeamPicker: React.FC<{
  onChange: (userToken: UserToken) => void;
  selectedUser?: UserMapItem;
}> = ({ onChange, selectedUser }) => {
  const { user: currentUser } = useAuth();
  const { userToken } = useParams<{ userToken?: UserToken }>();
  const { data: managers } = useTeamPickerManagers();
  const extraUsers = selectedUser ? [selectedUser] : [currentUser];
  const pickerUsers = uniqBy([...(managers ?? []), ...extraUsers], 'token');
  if (pickerUsers.length === 0) {
    return null;
  }
  return (
    <UserPicker
      selectedUserToken={selectedUser?.token ?? userToken ?? currentUser.token}
      users={pickerUsers}
      onChange={onChange}
    />
  );
};
