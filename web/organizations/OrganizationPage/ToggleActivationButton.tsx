import { PauseCircleOutlined, PlayCircleOutlined } from '@ant-design/icons';
import { IOrganization } from '@shared/types';
import { del, post } from '@web/common/api';
import { MenuRow } from '@web/components/MenuRow';
import { Spacer } from '@web/components/layout';
import { Popconfirm, message } from 'antd';
import * as React from 'react';

export const ToggleActivationButton: React.FC<{
  organization: IOrganization;
  onChangesSaved: () => void;
}> = ({ organization, onChangesSaved }) => {
  const [isActivating, setIsActivating] = React.useState(false);

  const handleClick = async () => {
    if (isActivating) return;

    setIsActivating(true);
    try {
      if (organization.activationDate) {
        await del(`/organizations/${organization.token}/activation`);
      } else {
        await post(`/organizations/${organization.token}/activation`);
      }
      void message.success('Success');
      onChangesSaved();
    } catch (error) {
      console.error(error);
      void message.error('Failed');
    } finally {
      setIsActivating(false);
    }
  };

  return (
    <Popconfirm
      title={
        organization.activationDate
          ? 'Are you sure you wish to deactivate this organization?'
          : 'Are you sure you wish to activate this organization?'
      }
      onConfirm={handleClick}
    >
      <MenuRow>
        {organization.activationDate ? (
          <PauseCircleOutlined />
        ) : (
          <PlayCircleOutlined />
        )}
        <Spacer size={10} />{' '}
        {organization.activationDate ? 'Deactivate' : 'Activate'} Organization
      </MenuRow>
    </Popconfirm>
  );
};
