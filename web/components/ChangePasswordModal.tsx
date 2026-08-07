import { useAuth } from '@web/auth/useAuth';
import { put } from '@web/common/api';
import { Spacer } from '@web/components/layout';
import { Modal, message } from 'antd';
import PasswordInput from 'antd/lib/input/Password';
import * as React from 'react';

interface ChangePasswordProps {
  onClose: () => void;
  open: boolean;
  userToken: string;
}

export const ChangePasswordModal: React.FC<ChangePasswordProps> = ({
  onClose,
  open,
  userToken,
}) => {
  const { user } = useAuth();
  const [password, setPassword] = React.useState('');

  const handlePasswordChanged = (event) =>
    setPassword(event.currentTarget.value);

  const handleUpdateClicked = async () => {
    try {
      await put(`/users/${userToken ?? user.token}/password`, { password });
      setPassword('');
      void message.success('Password updated');
      onClose();
    } catch (error) {
      void message.error('Failed to update password');
    }
  };

  return (
    <Modal
      title="Set Password"
      open={open}
      onOk={handleUpdateClicked}
      onCancel={onClose}
      okButtonProps={{ disabled: !password || password.length < 4 }}
      width={300}
    >
      <Spacer size={20} />
      <PasswordInput value={password} onChange={handlePasswordChanged} />
      <Spacer size={20} />
    </Modal>
  );
};
