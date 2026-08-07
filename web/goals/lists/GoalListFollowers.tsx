import { EditOutlined } from '@ant-design/icons';
import { updateGoalList } from '@client/GoalsClient';
import { IGoalList } from '@shared/goals';
import { UserToken } from '@shared/types';
import { UserMessage } from '@web/components/UserMessage';
import { Column, Row } from '@web/components/layout';
import { Text } from '@web/components/typography';
import { message } from 'antd';
import * as React from 'react';

import { SelectUsersModal } from '../../components/SelectUsersModal';

export const GoalListFollowers: React.FC<{
  list: IGoalList;
  onChange: () => void;
}> = ({ list, onChange }) => {
  const [showEditFollowers, setShowEditFollowers] = React.useState(false);

  const handleUpdate = async (userTokens: UserToken[]) => {
    try {
      await updateGoalList(list.token, { followers: userTokens });
      onChange();
      setShowEditFollowers(false);
    } catch (error) {
      void message.error('Error updating goal');
    }
  };

  return (
    <Row style={{ alignItems: 'flex-start' }}>
      <Text style={{ minWidth: 120 }}>
        Followers{' '}
        <EditOutlined
          onClick={() => {
            setShowEditFollowers(true);
          }}
        />
      </Text>
      <Column gap={6} style={{ padding: '3px 0' }}>
        {list.followers?.map((user) => (
          <UserMessage
            key={`follower_${user.token}`}
            style={{ gap: 6 }}
            avatarSize={18}
            user={user}
          />
        ))}
      </Column>
      {list.followers?.length === 0 && (
        <Text style={{ lineHeight: '24px' }}>None</Text>
      )}
      {showEditFollowers && (
        <SelectUsersModal
          title="Update Followers"
          label="A list of all individuals following this list"
          initialUsers={list.followers}
          onSave={handleUpdate}
          onCancel={() => {
            setShowEditFollowers(false);
          }}
        />
      )}
    </Row>
  );
};
