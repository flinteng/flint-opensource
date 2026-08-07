import { SupportedTimezone } from '@shared/timezones';
import { IOrganization, ISlackAccess } from '@shared/types';
import { useAuth } from '@web/auth/useAuth';
import { patch } from '@web/common/api';
import { IS_PRODUCTION } from '@web/common/const';
import { LabelledCheckbox } from '@web/components/LabelledCheckbox';
import { Column, Spacer } from '@web/components/layout';
import { Small } from '@web/components/typography';
import { Button, Divider, Form, Input, Select, message } from 'antd';
import TextArea, { TextAreaProps } from 'antd/lib/input/TextArea';
import React, { useEffect } from 'react';

interface Props {
  onUpdate: (organization: IOrganization) => void;
  organization: IOrganization | null;
  slackAccess?: ISlackAccess;
}

export const EditOrganizationForm: React.FC<Props> = ({
  onUpdate,
  organization: initialOrganization,
  slackAccess,
}) => {
  const { isSuper } = useAuth();
  const [form] = Form.useForm<IOrganization>();
  const [isSaving, setIsSaving] = React.useState(false);

  useEffect(() => {
    form.resetFields();
  }, [initialOrganization]);

  const handleUpdate = async () => {
    setIsSaving(true);
    let organization: IOrganization;
    try {
      organization = await form.validateFields();
      organization.emailWhitelist = organization.emailWhitelist
        ?.map((str) => str.trim())
        ?.filter((str) => !!str);
    } catch (error) {
      // ignore validation errors and rely on inline error messages
      setIsSaving(false);
      return;
    }

    try {
      const saved = await patch<IOrganization>(
        `/organizations/${initialOrganization.token}`,
        organization,
      );
      void message.success('Successfully updated organization');
      onUpdate(saved);
    } catch (error) {
      console.error(error);
      void message.error('Failed to update organization');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Form
      form={form}
      name="basic"
      autoComplete="off"
      layout="vertical"
      initialValues={initialOrganization}
      style={{ maxWidth: '600px' }}
    >
      <Form.Item
        label="Name"
        name="name"
        rules={[{ required: true, message: 'Name is required' }]}
      >
        <Input disabled={isSaving} autoFocus />
      </Form.Item>
      <Form.Item
        label="Default timezone"
        name="defaultTimezone"
        rules={[{ required: true, message: 'Default timezone is required' }]}
      >
        <Select disabled={isSaving}>
          {Object.values(SupportedTimezone).map((timezone) => (
            <Select.Option key={timezone} value={timezone}>
              {timezone}
            </Select.Option>
          ))}
        </Select>
      </Form.Item>

      <Divider orientation="left">Slack Options</Divider>

      <Form.Item label="Slack Id">
        {slackAccess ? slackAccess.slackId : 'Not installed'}
      </Form.Item>

      <Form.Item label="Email Whitelist" name="emailWhitelist">
        <TextAreaArray disabled={isSaving} />
      </Form.Item>

      <Divider orientation="left">Notifications</Divider>

      <Form.Item label={null} name="journalNotificationsActive">
        <LabelledCheckbox label="Send journal related notifications to enrolled users" />
      </Form.Item>

      {isSuper && (
        <>
          <Divider orientation="left">Security</Divider>
          <Form.Item label={null} name="opsCanImpersonate">
            <LabelledCheckbox label="Allow ops to impersonate users on this organization" />
          </Form.Item>
          <Divider orientation="left">Debug</Divider>
          <Column>
            <Form.Item
              label="Debug channel"
              name="debugChannel"
              style={{ margin: 0 }}
            >
              <Input disabled={isSaving || IS_PRODUCTION} />
            </Form.Item>
            <Small>
              All slack messages sent to this org will also be sent to this
              channel
            </Small>
            <Spacer />
          </Column>
        </>
      )}

      <Button type="primary" onClick={handleUpdate}>
        Update
      </Button>
    </Form>
  );
};

type TextAreaArrayProps = Omit<TextAreaProps, 'value'> & {
  value?: string[];
  onChange?: (value: string[]) => void;
};
const TextAreaArray: React.FC<TextAreaArrayProps> = ({
  value,
  onChange,
  ...props
}) => {
  return (
    <TextArea
      value={value?.join('\n') ?? ''}
      onChange={(e) => onChange(e.target.value.split('\n'))}
      {...props}
    />
  );
};
