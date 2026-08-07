import { ChangePasswordModal } from '@web/components/ChangePasswordModal';
import { Button } from 'antd';
import * as React from 'react';

export const ChangePasswordButton: React.FC<{ userToken: string }> = ({
  userToken,
}) => {
  const [changePasswordOpen, setChangePasswordOpen] = React.useState(false);

  return (
    <>
      <Button onClick={() => setChangePasswordOpen(true)}>
        Change Password
      </Button>
      <ChangePasswordModal
        userToken={userToken}
        open={changePasswordOpen}
        onClose={() => setChangePasswordOpen(false)}
      />
    </>
  );
};
