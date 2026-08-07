import { ReloadOutlined } from '@ant-design/icons';
import { scheduleAlignmentIndicatorUpdates } from '@client/AlignmentClient';
import { OrganizationToken } from '@shared/types';
import { MenuRow } from '@web/components/MenuRow';
import { Spacer } from '@web/components/layout';
import { Popconfirm, message } from 'antd';
import React from 'react';

export const UpdateAlignmentIndicatorsButton: React.FC<{
  organizationToken: OrganizationToken;
  disabled: boolean;
}> = ({ organizationToken, disabled }) => {
  const [isUpdating, setIsUpdating] = React.useState(false);

  const handleClick = async () => {
    if (isUpdating) {
      return;
    }
    setIsUpdating(true);
    try {
      await scheduleAlignmentIndicatorUpdates(organizationToken);
      void message.success('Success');
    } catch (error) {
      console.error(error);
      void message.error('Failed');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <Popconfirm
      title={
        'Are you sure you want refresh all alignment indicators for users in this organization?'
      }
      onConfirm={handleClick}
      disabled={disabled}
    >
      <MenuRow>
        <ReloadOutlined />
        <Spacer size={10} />
        Update Alignment Indicators
      </MenuRow>
    </Popconfirm>
  );
};
