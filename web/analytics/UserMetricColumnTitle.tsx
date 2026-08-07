import { QuestionCircleOutlined } from '@ant-design/icons';
import {
  MetricType,
  UserMetricTypeDescriptions,
  UserMetricTypeLabels,
} from '@shared/analytics';
import { NoWrap } from '@web/components/layout';
import { Text } from '@web/components/typography';
import { Tooltip } from 'antd';
import * as React from 'react';
import styled from 'styled-components';

export const UserMetricColumnTitle: React.FC<{
  metricType: MetricType;
}> = ({ metricType }) => {
  const descriptions = UserMetricTypeDescriptions;
  const labels = UserMetricTypeLabels;
  switch (metricType) {
    case MetricType.GOALS:
      return (
        <MetricLabel>
          <NoWrap>
            Goals{' '}
            <Tooltip title={descriptions[metricType]}>
              <TitleTooltipIcon />
            </Tooltip>
          </NoWrap>
        </MetricLabel>
      );
    case MetricType.JOURNAL_WEEKLY_ENTRIES:
      return (
        <MetricLabel>
          Weekly Journal{' '}
          <NoWrap>
            Entries{' '}
            <Tooltip title={descriptions[metricType]}>
              <TitleTooltipIcon />
            </Tooltip>
          </NoWrap>
        </MetricLabel>
      );
    case MetricType.ONE_ON_ONES_USERS_WITH_COMPLETED:
      return (
        <MetricLabel>
          Completed{' '}
          <NoWrap>
            1-on-1s{' '}
            <Tooltip title={descriptions[metricType]}>
              <TitleTooltipIcon />
            </Tooltip>
          </NoWrap>
        </MetricLabel>
      );
    case MetricType.ONE_ON_ONES_ALIGNMENT:
      return (
        <MetricLabel>
          1-on-1s{' '}
          <NoWrap>
            Alignment{' '}
            <Tooltip title={descriptions[metricType]}>
              <TitleTooltipIcon />
            </Tooltip>
          </NoWrap>
        </MetricLabel>
      );
    case MetricType.JOURNAL_ALIGNMENT:
      return (
        <MetricLabel>
          Accomplishments{' '}
          <NoWrap>
            Alignment{' '}
            <Tooltip title={descriptions[metricType]}>
              <TitleTooltipIcon />
            </Tooltip>
          </NoWrap>
        </MetricLabel>
      );
    case MetricType.MANAGER_ONE_ON_ONES_SCHEDULED:
      return (
        <MetricLabel>
          Scheduled Manager{' '}
          <NoWrap>
            1-on-1s{' '}
            <Tooltip title={descriptions[metricType]}>
              <TitleTooltipIcon />
            </Tooltip>
          </NoWrap>
        </MetricLabel>
      );
    case MetricType.JOURNAL_USER_WITH_ENTRIES:
      return (
        <MetricLabel>
          Journal
          <NoWrap>
            Activity{' '}
            <Tooltip title={descriptions[metricType]}>
              <TitleTooltipIcon />
            </Tooltip>
          </NoWrap>
        </MetricLabel>
      );
    default:
      return (
        <MetricLabel>
          {labels[metricType]}{' '}
          <Tooltip title={descriptions[metricType]}>
            <TitleTooltipIcon />
          </Tooltip>
        </MetricLabel>
      );
  }
};

export const MetricLabel = styled(Text)`
  font-weight: 500;
  line-height: 18px;
`;

export const TitleTooltipIcon = styled(QuestionCircleOutlined)`
  font-size: 13px;
  color: #888;
`;
