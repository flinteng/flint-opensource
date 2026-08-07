import { UserMapItem } from '@shared/types';
import { useResponsive } from '@web/app/responsive';
import { UserAvatar } from '@web/components/UserAvatar';
import { Tooltip } from 'antd';
import { uniqBy } from 'lodash';
import * as React from 'react';
import styled from 'styled-components';

const AVATAR_SIZE = 24;

export const ImpactEntryCollaborators: React.FC<{
  collaborators: UserMapItem[];
  alignLeft?: boolean;
}> = ({ collaborators, alignLeft = false }) => {
  if (collaborators.length === 0) {
    return null;
  }

  const { isMobile } = useResponsive();
  const maxAvatars = isMobile ? 4 : 6;
  const uniqueUsers = uniqBy(
    collaborators.filter((user) => !!user),
    'token',
  );
  let subsetUsers: UserMapItem[];

  if (uniqueUsers.length > maxAvatars) {
    subsetUsers = uniqueUsers.slice(0, maxAvatars - 1);
  } else if (uniqueUsers.length === maxAvatars) {
    subsetUsers = uniqueUsers.slice(0, maxAvatars);
  } else {
    subsetUsers = uniqueUsers;
  }
  const moreCount = uniqueUsers.length - subsetUsers.length;
  const totalAvatars = Math.min(maxAvatars, uniqueUsers.length);
  const computeRight = (index: number) =>
    (index + 1 - totalAvatars) * (AVATAR_SIZE / 2);
  const computeLeft = (index: number) => index * (AVATAR_SIZE / 2) * -1;

  return (
    <Tooltip
      trigger={isMobile ? 'click' : 'hover'}
      title={`Shared with ${uniqueUsers.map((user) => user.name).join(', ')}`}
    >
      <CollaboratorsContainer>
        {subsetUsers.map((user, index) => (
          <AvatarContainer
            key={user.token}
            style={
              alignLeft
                ? { left: computeLeft(index) }
                : { right: computeRight(index) }
            }
          >
            <UserAvatar user={user} size={AVATAR_SIZE} />
          </AvatarContainer>
        ))}
        {moreCount > 0 && (
          <MoreCollaboratorsCircle
            style={
              alignLeft ? { left: computeLeft(subsetUsers.length) } : undefined
            }
          >
            +{moreCount}
          </MoreCollaboratorsCircle>
        )}
      </CollaboratorsContainer>
    </Tooltip>
  );
};

const CollaboratorsContainer = styled.section`
  display: flex;
`;
const AvatarContainer = styled.section`
  position: relative;
  border: 1px solid white;
  width: ${AVATAR_SIZE + 2}px;
  height: ${AVATAR_SIZE + 2}px;
  border-radius: 50%;
`;
const MoreCollaboratorsCircle = styled.span`
  display: block;
  position: relative;
  border: 1px solid white;
  width: ${AVATAR_SIZE + 2}px;
  height: ${AVATAR_SIZE + 2}px;
  border-radius: 50%;
  background: #666;
  color: white;
  line-height: ${AVATAR_SIZE}px;
  font-size: 10px;
  text-align: center;
  padding-right: 1px;
`;
