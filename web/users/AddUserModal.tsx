import { IUser, OrganizationToken, UserRole } from '@shared/types';
import { post } from '@web/common/api';
import { SelectRole } from '@web/components/SelectRole';
import { Form, Input, Modal, message } from 'antd';
import React from 'react';

interface Props {
  onCancel: () => void;
  onAdd: (user: IUser) => void;
  open: boolean;
  organizationToken?: OrganizationToken;
}

export const AddUserModal: React.FC<Props> = ({
  onAdd,
  onCancel,
  open,
  organizationToken,
}) => {
  const [form] = Form.useForm<IUser>();
  const [isSaving, setIsSaving] = React.useState(false);

  const handleOk = async () => {
    setIsSaving(true);
    let user: IUser;
    try {
      user = await form.validateFields();
      user.organizationToken = organizationToken;
    } catch (error) {
      // ignore validation errors and rely on inline error messages
      setIsSaving(false);
      return;
    }

    try {
      const savedUser = await post<IUser>('/users', user);
      void message.success('Successfully added user');
      form.resetFields();
      onAdd(savedUser);
    } catch (error) {
      void message.error(error.displayMessage ?? 'Failed to add user');
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    setIsSaving(false);
    form.resetFields();
  };

  return (
    <Modal
      title="Add User"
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
        labelCol={{ span: 8 }}
        wrapperCol={{ span: 24 }}
        autoComplete="off"
        layout="vertical"
        initialValues={{ role: UserRole.ENROLLED }}
      >
        <Form.Item
          label="Name"
          name="name"
          rules={[{ required: true, message: 'Name is required' }]}
        >
          <Input disabled={isSaving} autoFocus />
        </Form.Item>

        <Form.Item
          label="Email"
          name="email"
          rules={[{ required: true, message: 'Email is required' }]}
        >
          <Input disabled={isSaving} />
        </Form.Item>

        <Form.Item label="Password" name="password">
          <Input.Password disabled={isSaving} />
        </Form.Item>

        <Form.Item label="Role" name="role">
          <SelectRole disabled={isSaving} />
        </Form.Item>
      </Form>
    </Modal>
  );
};
