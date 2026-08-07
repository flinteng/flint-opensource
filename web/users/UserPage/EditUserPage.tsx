import { deactivateUser } from '@client/DeactivationClient';
import { useGetProfile } from '@client/UsersClient';
import { IUser, UserToken } from '@shared/types';
import { primaryManager } from '@shared/users';
import { PageContent } from '@web/app/Page';
import { useAuth } from '@web/auth/useAuth';
import { del, patch } from '@web/common/api';
import { ChangePasswordModal } from '@web/components/ChangePasswordModal';
import { PageHeader } from '@web/components/PageHeader';
import { Pane } from '@web/components/Pane';
import { SelectRole } from '@web/components/SelectRole';
import { Row, Spacer } from '@web/components/layout';
import { Button, Form, Input, Select, Tooltip, message } from 'antd';
import * as React from 'react';
import { useNavigate, useParams } from 'react-router';

const EditUserPage: React.FC = () => {
  const [changePasswordOpen, setChangePasswordOpen] = React.useState(false);
  const { isSuper, isOperations, user } = useAuth();
  const navigate = useNavigate();
  const { userToken } = useParams<{ userToken: UserToken }>();
  const { data: profile, mutate: refreshUser } = useGetProfile(userToken);
  const [form] = Form.useForm<IUser>();
  React.useEffect(() => {
    if (profile) {
      form.resetFields();
    }
  }, [profile]);
  const [isSaving, setIsSaving] = React.useState(false);

  if (!profile) {
    return null;
  }

  const handleUpdate = async () => {
    setIsSaving(true);
    let user: IUser;
    try {
      user = await form.validateFields();
    } catch (error) {
      // ignore validation errors and rely on inline error messages
      setIsSaving(false);
      return;
    }

    try {
      await patch<IUser>(`/users/${profile.user.token}`, user);
      void message.success(`Successfully updated ${user.name}`);
      void refreshUser();
      navigate(-1);
    } catch (error) {
      void message.error('Failed to update user');
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetFirstLogin = async () => {
    await del(`/users/${userToken}/firstLogin`);
    void refreshUser();
  };

  const handleDeactivateUser = async () => {
    try {
      await deactivateUser(userToken);
      void message.success('User deactivated');
      navigate(-1);
    } catch (error) {
      void message.error('Error');
    }
  };

  const isInternal = isSuper || isOperations;

  return (
    <PageContent key={userToken}>
      <PageHeader
        title="Edit User"
        navigateBack
        secondaryActions={[
          isInternal
            ? {
                label: 'Reset First Login',
                onClick: handleResetFirstLogin,
                disabled: !profile.user.firstLoginDate,
                confirm: {
                  title: 'Reset First Login?',
                },
              }
            : null,
          {
            label: 'Set Password',
            onClick: () => {
              setChangePasswordOpen(true);
            },
          },
          isInternal
            ? {
                label: 'Deactivate User',
                onClick: handleDeactivateUser,
                confirm: {
                  title: 'Are you sure?',
                  description:
                    'This action will set this user as inactive so they can no longer log in. Moreover, the user will be removed from any teams and goals.',
                },
              }
            : null,
        ].filter((action) => !!action)}
      />

      <Spacer size={20} />

      <Pane>
        <Form
          form={form}
          name="basic"
          labelCol={{ span: 8 }}
          wrapperCol={{ span: 24 }}
          autoComplete="off"
          layout="vertical"
          initialValues={profile.user}
          style={{ maxWidth: 800 }}
        >
          <Form.Item
            label="Name"
            name="name"
            rules={[{ required: true, message: 'Name is required' }]}
          >
            <Input disabled={isSaving} />
          </Form.Item>

          <Form.Item label="Source" name="source">
            <Select>
              <Select.Option value="SLACK">Slack</Select.Option>
              <Select.Option value="MANUAL">Manual</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item label="Avatar Url" name="slackImageUrl">
            <Input />
          </Form.Item>

          <Form.Item label="Slack Id" name="slackId">
            <Input disabled={true} />
          </Form.Item>

          <Form.Item label="Github Login" name="githubLogin">
            <Input disabled={isSaving} />
          </Form.Item>

          <Form.Item
            label="Email"
            name="email"
            rules={[{ required: true, message: 'Email is required' }]}
          >
            <Input disabled={isSaving} />
          </Form.Item>

          <Form.Item label="Google Email" name="googleEmail">
            <Input disabled={isSaving} />
          </Form.Item>

          <Form.Item label="Manager">
            <Tooltip title="Managers are now set by adding a user to a team in the Admin teams page. This page is available by impersonating a IT Admin user.">
              <Input value={primaryManager(profile.managers)?.name} disabled />
            </Tooltip>
          </Form.Item>

          {user.token !== userToken && (
            <Form.Item label="Role" name="role">
              <SelectRole disabled={isSaving} />
            </Form.Item>
          )}

          <Spacer size={20} />
          <Row gap={12}>
            <Button
              type="primary"
              loading={isSaving}
              onClick={() => {
                void handleUpdate();
              }}
              style={{ width: 140 }}
            >
              Update
            </Button>
            <Button
              type="default"
              loading={isSaving}
              onClick={() => {
                navigate(-1);
              }}
              style={{ width: 140 }}
            >
              Cancel
            </Button>
          </Row>
        </Form>
      </Pane>
      <Spacer />
      <ChangePasswordModal
        userToken={userToken}
        open={changePasswordOpen}
        onClose={() => setChangePasswordOpen(false)}
      />
    </PageContent>
  );
};

export default EditUserPage;
