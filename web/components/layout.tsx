import { IF_MOBILE, useResponsive } from '@web/app/responsive';
import * as React from 'react';
import styled from 'styled-components';

export const Grid = styled.div<{
  gap?: number;
  rows?: string;
  columns?: string;
}>`
  display: grid;
  grid-template-columns: ${(props) => props.columns ?? '1fr 1fr'};
  gap: ${(props) => props.gap || 0}px;
  ${(props) => (props.rows ? `grid-template-rows: ${props.rows}` : '')}
`;

export const Flex = styled.div<{ gap?: number }>`
  display: flex;
  gap: ${(props) => props.gap || 0}px;
`;

export const Row = styled.div<{ gap?: number }>`
  display: flex;
  align-items: center;
  gap: ${(props) => props.gap || 0}px;
`;

export const WrapRow = styled.div<{ gap?: number }>`
  display: flex;
  flex-wrap: wrap;
  gap: ${(props) => props.gap || 0}px;
`;

export const ResponsiveRow = styled(Row)`
  ${IF_MOBILE} {
    flex-direction: column;
  }
`;

export const Column = styled.div<{ gap?: number }>`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.gap || 0}px;
`;

export const Spacer = styled.div<{ size?: number }>`
  width: ${(props) => props.size ?? 24}px;
  height: ${(props) => props.size ?? 24}px;
  flex-shrink: 0;
  flex-grow: 0;
`;

export const GrowingSpacer = styled.div<{ min?: number }>`
  flex: 1;
  ${(props) =>
    props.min > 0
      ? `
    min-height: ${props.min}px;
    min-width: ${props.min}px;
  `
      : ''};
`;

export const Center = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
`;

export const NoWrap = styled.div`
  white-space: nowrap;
`;

export const Max = styled.div<{ width: string }>`
  max-width: ${(props) => props.width};
`;

export const Absolute = styled.div<{
  top?: number;
  right?: number;
  left?: number;
  bottom?: number;
}>`
  position: absolute;
  ${(props) => (props.top !== undefined ? `top: ${props.top}px;` : '')}
  ${(props) => (props.right !== undefined ? `right: ${props.right}px;` : '')}
  ${(props) => (props.left !== undefined ? `left: ${props.left}px;` : '')}
  ${(props) => (props.bottom !== undefined ? `bottom: ${props.bottom}px;` : '')}
`;

export const Relative = styled.div`
  position: relative;
`;

export const SplitLayout = styled.section`
  display: grid;
  gap: 32px;
  cursor: text;
  grid-template-columns: calc(60% - 32px) 40%;
`;

export const PageGridLayout: React.FC<{
  left: React.ReactNode;
  right: React.ReactNode | null;
}> = ({ left, right }) => {
  const { isMobile } = useResponsive();

  if (isMobile) {
    return (
      <Column gap={24}>
        {left}
        {right}
      </Column>
    );
  }

  return (
    <Grid columns="calc(66% - 24px) 34%" gap={24}>
      <Column>{left}</Column>
      <Column style={{ paddingLeft: 24, borderLeft: '1px solid #f0f0f0' }}>
        {right}
      </Column>
    </Grid>
  );
};
