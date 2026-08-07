import { UserMapItem } from '@shared/types';
import { UserMessage } from '@web/components/UserMessage';
import { Text } from '@web/components/typography';
import * as React from 'react';

export const ImpactNoFeedbackProvided: React.FC<{
  giver: UserMapItem;
  onEdit?: () => void;
}> = ({ giver, onEdit }) => {
  return (
    <UserMessage user={giver} avatarSize={24} fontSize={12} onEdit={onEdit}>
      <Text>No feedback provided</Text>
    </UserMessage>
  );
};
