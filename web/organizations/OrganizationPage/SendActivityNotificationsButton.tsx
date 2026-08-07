import { MailOutlined } from '@ant-design/icons';
import { sendActivityNotifications } from '@client/ActivityNotificationsClient';
import { IOrganization } from '@shared/types';
import { IS_PRODUCTION } from '@web/common/const';
import { MenuRow } from '@web/components/MenuRow';
import { Spacer } from '@web/components/layout';
import { Popconfirm, message } from 'antd';
import * as React from 'react';

export const SendActivityNotificationsButton: React.FC<{
  organization: IOrganization;
}> = ({ organization }) => {
  const handleClick = async () => {
    try {
      await sendActivityNotifications(organization.token);
      void message.success('Success');
    } catch (error) {
      console.error(error);
      void message.error('Failed');
    }
  };

  if (IS_PRODUCTION) {
    return null;
  }

  return (
    <Popconfirm
      title="Are you sure you wish to send activity notifications now?"
      onConfirm={handleClick}
    >
      <MenuRow>
        <MailOutlined />
        <Spacer size={10} /> Send Activity Notifications
      </MenuRow>
    </Popconfirm>
  );
};
