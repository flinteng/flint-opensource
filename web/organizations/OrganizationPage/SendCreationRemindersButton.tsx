import { MailOutlined } from '@ant-design/icons';
import { IOrganization } from '@shared/types';
import { post } from '@web/common/api';
import { MenuRow } from '@web/components/MenuRow';
import { Spacer } from '@web/components/layout';
import { Popconfirm, message } from 'antd';
import * as React from 'react';

export const SendCreationRemindersButton: React.FC<{
  organization: IOrganization;
}> = ({ organization }) => {
  const handleClick = async () => {
    try {
      await post(
        `/impacts/notifications/${organization.token}/sendCreateReminderNotifications`,
      );
      void message.success('Success');
    } catch (error) {
      console.error(error);
      void message.error('Failed');
    }
  };

  return (
    <Popconfirm
      title="Are you sure you wish to send creation reminders now?"
      onConfirm={handleClick}
      disabled={!organization.journalNotificationsActive}
    >
      <MenuRow>
        <MailOutlined />
        <Spacer size={10} /> Send Creation Reminders
      </MenuRow>
    </Popconfirm>
  );
};
