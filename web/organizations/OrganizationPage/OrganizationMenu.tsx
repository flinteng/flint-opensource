import { MenuOutlined } from '@ant-design/icons';
import { IOrganization, ISlackAccess } from '@shared/types';
import { Dropdown, MenuProps } from 'antd';
import * as React from 'react';

import { DeleteOrganizationButton } from './DeleteOrganizationButton';
import { SendActivityNotificationsButton } from './SendActivityNotificationsButton';
import { SendCreationRemindersButton } from './SendCreationRemindersButton';
import { SendWelcomeButton } from './SendWelcomeButton';
import { TextSlackAccessButton } from './TestSlackAccessButton';
import { ToggleActivationButton } from './ToggleActivationButton';
import { UnlinkSlackAccessButton } from './UnlinkSlackAccessButton';
import { UpdateAlignmentIndicatorsButton } from './UpdateAlignmentIndicatorsButton';

export const OrganizationMenu: React.FC<{
  organization: IOrganization;
  slackAccess?: ISlackAccess;
  onOrganizationUpdate: () => void;
  onSlackAccessUpdate: () => void;
  onDelete: () => void;
}> = ({
  organization,
  slackAccess,
  onOrganizationUpdate,
  onSlackAccessUpdate,
  onDelete,
}) => {
  let key = 0;
  const items: MenuProps['items'] = [
    {
      key: `${key++}`,
      label: (
        <ToggleActivationButton
          organization={organization}
          onChangesSaved={onOrganizationUpdate}
        />
      ),
    },
    slackAccess && {
      key: `${key++}`,
      label: <TextSlackAccessButton organizationToken={organization.token} />,
    },
    slackAccess && {
      key: `${key++}`,
      label: (
        <UnlinkSlackAccessButton
          slackAccess={slackAccess}
          onDelete={onSlackAccessUpdate}
        />
      ),
    },
    {
      key: `${key++}`,
      label: <SendCreationRemindersButton organization={organization} />,
    },
    {
      key: `${key++}`,
      label: <SendActivityNotificationsButton organization={organization} />,
    },
    {
      key: `${key++}`,
      label: (
        <UpdateAlignmentIndicatorsButton
          organizationToken={organization.token}
          disabled={!organization.activationDate}
        />
      ),
      disabled: !organization.activationDate,
    },
    {
      key: `${key++}`,
      label: (
        <SendWelcomeButton
          organizationToken={organization.token}
          disabled={!organization.activationDate}
        />
      ),
      disabled: !organization.activationDate,
    },
    {
      key: `${key++}`,
      label: (
        <DeleteOrganizationButton
          organizationToken={organization.token}
          onDelete={onDelete}
          disabled={!!organization.activationDate}
        />
      ),
      danger: true,
      disabled: !!organization.activationDate,
    },
  ].filter((item) => !!item);

  return (
    <Dropdown trigger={['click']} menu={{ items }}>
      <MenuOutlined style={{ fontSize: 14 }} />
    </Dropdown>
  );
};
