import { IReflectionResponse } from '@shared/reflections';
import { Column } from '@web/components/layout';
import { ReflectionResponseItem } from '@web/reflections/ReflectionResponseList';
import React from 'react';
import styled from 'styled-components';

export const CounterpartResponseSection: React.FC<{
  counterpartResponse?: IReflectionResponse;
}> = ({ counterpartResponse }) => {
  if (!counterpartResponse) {
    return null;
  }

  return (
    <Column style={{ width: 800 }}>
      <BlockquoteSection>
        <ReflectionResponseItem
          response={counterpartResponse}
          allowReply={false}
        />
      </BlockquoteSection>
    </Column>
  );
};

export const BlockquoteSection = styled(Column)`
  border-left: 6px solid #d9d9d9;
  padding-left: 16px;
  margin: 6px 0px 6px 0px;
`;
