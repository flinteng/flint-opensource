import { EditOutlined } from '@ant-design/icons';
import { updateGoal } from '@client/GoalsClient';
import { IGoal } from '@shared/goals';
import { UserToken } from '@shared/types';
import { UserMessage } from '@web/components/UserMessage';
import { Column, Row } from '@web/components/layout';
import { Text } from '@web/components/typography';
import { message } from 'antd';
import * as React from 'react';

import { SelectUsersModal } from '../components/SelectUsersModal';

export const GoalFollowers: React.FC<{
  goal: IGoal;
  onChange: () => void;
}> = ({ goal, onChange }) => {
  const [showEditFollowers, setShowEditFollowers] = React.useState(false);

  if (!goal.isPublic) {
    return null;
  }

  const handleUpdate = async (userTokens: UserToken[]) => {
    try {
      await updateGoal({ followers: userTokens }, goal.token);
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
        {goal.followers?.map((user) => (
          <UserMessage
            key={`follower_${user.token}`}
            style={{ gap: 6 }}
            avatarSize={18}
            user={user}
          />
        ))}
        {goal.followers?.length === 0 && <Text>None</Text>}
      </Column>
      {showEditFollowers && (
        <SelectUsersModal
          title="Update Followers"
          label="A list of all individuals following this goal"
          initialUsers={goal.followers}
          onSave={handleUpdate}
          onCancel={() => {
            setShowEditFollowers(false);
          }}
        />
      )}
    </Row>
  );
};
