import { useAuth } from '@web/auth/useAuth';
import { useApi } from '@web/common/useApi';
import { Column, Row, Spacer } from '@web/components/layout';
import * as React from 'react';
import styled from 'styled-components';

export const PersonalInfo: React.FC = () => {
  const { user } = useAuth();
  const { data: initialUser } = useApi(`/users/${user.token}`);

  if (!initialUser) {
    return null;
  }

  return (
    <Column>
      <Row>
        <Label>Name:</Label>
        {initialUser.name}
      </Row>
      <Spacer size={10} />
      <Row>
        <Label>Email:</Label>
        {initialUser.email}
      </Row>
    </Column>
  );
};

const Label = styled.label`
  width: 70px;
  font-weight: 600;
`;
