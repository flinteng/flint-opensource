import { ApiOutlined } from '@ant-design/icons';
import { OrganizationToken } from '@shared/types';
import { AuthTestResponse } from '@slack/web-api';
import { put } from '@web/common/api';
import { MenuRow } from '@web/components/MenuRow';
import { Spacer } from '@web/components/layout';
import { Text } from '@web/components/text';
import { message } from 'antd';
import React from 'react';

export const TextSlackAccessButton: React.FC<{
  organizationToken: OrganizationToken;
}> = ({ organizationToken }) => {
  const handleClick = async () => {
    try {
      const response = await put<AuthTestResponse>(
        `/slack/${organizationToken}/test`,
      );
      if (response.ok) {
        void message.success('Success');
      } else {
        void message.error(response.error ?? "Something's not right");
      }
    } catch (error) {
      console.error(error);
      void message.error('Failed');
    }
  };

  return (
    <MenuRow onClick={handleClick}>
      <ApiOutlined />
      <Spacer size={10} />
      <Text>Test Slack</Text>
    </MenuRow>
  );
};
