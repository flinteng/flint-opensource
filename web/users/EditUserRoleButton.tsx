import { EditOutlined } from '@ant-design/icons';
import { IUser } from '@shared/types';
import { patch } from '@web/common/api';
import { InvisibleButton } from '@web/components/InvisibleButton';
import { SelectRole } from '@web/components/SelectRole';
import { Form, Modal, message } from 'antd';
import React, { useState } from 'react';

export const EditUserRoleButton: React.FC<{
  onChange: () => void;
  user: IUser;
}> = ({ onChange, user }) => {
  const [open, setOpen] = useState(false);

  const showModal = () => {
    setOpen(true);
  };

  const handleCancel = () => {
    setOpen(false);
  };

  const handleChange = () => {
    onChange();
    setOpen(false);
  };

  return (
    <>
      <InvisibleButton onClick={showModal}>
        <EditOutlined />
      </InvisibleButton>
      <EditUserRoleModal
        open={open}
        user={user}
        onChange={handleChange}
        onCancel={handleCancel}
      />
    </>
  );
};

interface Props {
  onCancel: () => void;
  onChange: () => void;
  open: boolean;
  user: IUser;
}

export const EditUserRoleModal: React.FC<Props> = ({
  onChange,
  onCancel,
  open,
  user,
}) => {
  const [form] = Form.useForm<IUser>();
  const [isSaving, setIsSaving] = React.useState(false);

  const handleOk = async () => {
    setIsSaving(true);
    try {
      const userFields = await form.validateFields();
      await patch<IUser>(`/users/${user.token}`, userFields);
      void message.success('Successfully updated user role');
      onChange();
    } catch (error) {
      void message.error('Error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    setIsSaving(false);
  };

  return (
    <Modal
      title="Edit Role"
      open={open}
      onOk={() => {
        void handleOk();
      }}
      afterClose={handleClose}
      confirmLoading={isSaving}
      onCancel={onCancel}
      width="400px"
    >
      <Form
        form={form}
        name="basic"
        autoComplete="off"
        layout="vertical"
        initialValues={{ role: user.role }}
      >
        <Form.Item label="Role" name="role">
          <SelectRole disabled={isSaving} />
        </Form.Item>
      </Form>
    </Modal>
  );
};
