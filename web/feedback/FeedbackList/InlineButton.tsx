import { Row } from '@web/components/layout';
import styled from 'styled-components';

import { TypographyCss } from '../../components/typography';

export const InlineButton = styled(Row)`
  ${TypographyCss.Small}
  display: inline-flex;
  align-items: center;
  cursor: pointer;
  gap: 6px;
  height: 28px;
  padding: 0 12px;

  &:hover {
    background: rgba(0, 0, 0, 0.04);
    border-radius: var(--default-border-radius);
  }
`;
