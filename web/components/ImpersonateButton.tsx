import { UserSwitchOutlined } from '@ant-design/icons';
import { UserToken } from '@shared/types';
import { useAuth } from '@web/auth/useAuth';
import * as React from 'react';

import { ConfirmButton } from './ConfirmButton';

export const ImpersonateButton: React.FC<{
  userToken: UserToken;
  disabled?: boolean;
  hideLabel?: boolean;
  style?: React.CSSProperties;
}> = ({ userToken, disabled, hideLabel = false, style }) => {
  const { impersonate, isSuper, isOperations } = useAuth();
  if (!isSuper && !isOperations) {
    return null;
  }

  return (
    <ConfirmButton
      title="Are you sure?"
      description="Everything done while impersonating this user will effect their account!"
      okText="Impersonate"
      onConfirm={() => {
        void impersonate(userToken);
      }}
      disabled={disabled}
      type="text"
      style={style}
    >
      <UserSwitchOutlined />
      {!hideLabel && ' Impersonate'}
    </ConfirmButton>
  );
};
