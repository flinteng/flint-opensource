import {
  errorColor,
  successColor,
  warningColor,
} from '@web/app/styles/ColorStyles';
import { Text } from '@web/components/typography';
import { Tooltip } from 'antd';
import React from 'react';
import styled from 'styled-components';

import { ITeamIndicatorSummary } from './rowsToIndicatorSummary';

export const IndicatorSummaryBar: React.FC<{
  summary: ITeamIndicatorSummary;
}> = ({ summary }) => {
  const { total, unenrolled, red, yellow, green } = summary;
  // We ignore unenrolled users.
  const effectiveTotal = total - unenrolled;

  if (effectiveTotal === 0) {
    return <Text>N/A</Text>;
  }
  const cumulativeGreenPercent = (green / effectiveTotal) * 100;
  const cumulativeYellowPercent =
    cumulativeGreenPercent + (yellow / effectiveTotal) * 100;
  const cumulativeRedPercent =
    cumulativeYellowPercent + (red / effectiveTotal) * 100;

  const redColor = errorColor.lighten(0.5).string();
  const yellowColor = warningColor.string();
  const greenColor = successColor.lighten(0.7).string();

  const redComponent =
    cumulativeRedPercent > 0
      ? `${redColor} 0, ${redColor} ${cumulativeRedPercent}%`
      : '';
  const yellowComponent =
    cumulativeYellowPercent > 0
      ? `${yellowColor} 0, ${yellowColor} ${cumulativeYellowPercent}%`
      : '';
  const greenComponent =
    cumulativeGreenPercent > 0
      ? `${greenColor} 0, ${greenColor} ${cumulativeGreenPercent}%`
      : '';
  const components = [greenComponent, yellowComponent, redComponent]
    .filter((c) => c.length > 0)
    .join(', ');
  console.log(`linear-gradient(
    to right, 
    ${components}
    )`);
  return (
    <Tooltip title={`${Math.round((green * 100) / effectiveTotal)}% On Track`}>
      <Bar
        style={{
          background: `linear-gradient(
          to right, 
          ${components}
          )`,
        }}
      />
    </Tooltip>
  );
};

const Bar = styled.div`
  display: flex;
  padding: 0 6px;
  height: 14px;
  width: 122px;
  border-radius: 4px;
  align-items: center;
  justify-content: flex-start;
`;
