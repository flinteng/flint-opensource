import { MenuOutlined } from '@ant-design/icons';
import { Feature } from '@shared/features';
import { productDetails } from '@shared/reflections';
import {
  IReviewCycle,
  IReviewCycleDashboardRow,
  ScheduleMode,
  ShareMode,
} from '@shared/review-cycles';
import { IUser } from '@shared/types';
import { del } from '@web/common/api';
import { useFeature } from '@web/common/useFeature';
import { useModalConfirm } from '@web/common/useModalConfirm';
import { UserMessage } from '@web/components/UserMessage';
import { Column, GrowingSpacer, Row, Spacer } from '@web/components/layout';
import { Text } from '@web/components/typography';
import {
  Button,
  Dropdown,
  Empty,
  MenuProps,
  Skeleton,
  Table,
  message,
} from 'antd';
import { ColumnsType } from 'antd/es/table';
import * as React from 'react';
import styled from 'styled-components';

import { AddParticipantsModal } from './AddParticipantsModal';
import { DashboardRowActionsMenu } from './DashboardRowActionsMenu';
import { SelectParticipantFilter } from './SelectParticipantFilter';
import {
  AdminManagerReflectionCell,
  AdminPeerSelectionStatusCell,
  AdminSelfReflectionCell,
  PeerFeedbackReceivedCell,
  ReportsFeedbackReceivedCell,
  ReviewsSharedCell,
} from './dashboard';
import { useAdminDashboardSearch } from './useAdminDashboardSearch';

const DEFAULT_COLUMN_WIDTH = '150px';

export const ParticipantSummaryTable: React.FC<{
  reviewCycle: IReviewCycle;
  onChange: () => void;
}> = ({ reviewCycle, onChange }) => {
  const { booleanValue: disableCycleRelease } = useFeature(
    Feature.DISABLE_CYCLE_RELEASE,
  );
  const { booleanValue: enableNewCycleScheduling } = useFeature(
    Feature.ENABLE_NEW_CYCLE_SCHEDULING,
  );
  const { confirm, contextHolder } = useModalConfirm();

  const [showAddParticipants, setShowAddParticipants] = React.useState(false);
  const {
    searchResults,
    search: reloadDashboard,
    pagination,
    filter,
    setFilter,
    clearFilter,
  } = useAdminDashboardSearch(reviewCycle.token);
  if (!searchResults) {
    return <Skeleton />;
  }
  const { results: dashboardRows } = searchResults;

  const selfReviewProduct = productDetails(
    reviewCycle.selfReflectionProductName,
  );
  const selfReviewProductName = `Self ${selfReviewProduct.lowerCase}`;
  const managerReviewProduct = productDetails(
    reviewCycle.managerReviewProductName,
  );
  const managerReviewProductName = `Manager ${managerReviewProduct.lowerCase}`;
  const handleAddParticipants = async () => {
    void reloadDashboard();
    onChange();
    setShowAddParticipants(false);
  };

  const columns: ColumnsType<IReviewCycleDashboardRow> = [
    {
      title: 'Participant',
      dataIndex: 'participant',
      key: 'participant',
      render: (participant: IUser) => {
        return (
          <UserMessage user={participant} style={{ whiteSpace: 'nowrap' }} />
        );
      },
    },
    reviewCycle.peerReviewCycleEnabled
      ? {
          title: 'Peers',
          key: 'peers',
          align: 'center',
          width: DEFAULT_COLUMN_WIDTH,
          render: (_, row) => (
            <AdminPeerSelectionStatusCell
              row={row}
              reviewCycle={reviewCycle}
              isAdminView
            />
          ),
        }
      : undefined,
    reviewCycle.peerReviewCycleEnabled
      ? {
          title: 'Feedback received',
          key: 'feedbackReceived',
          align: 'center',
          width: 150,
          render: (_, row) => (
            <PeerFeedbackReceivedCell
              row={row}
              reviewCycle={reviewCycle}
              isAdminView
            />
          ),
        }
      : undefined,
    reviewCycle.upwardReviewCycleEnabled
      ? {
          title: 'Upward feedback',
          key: 'upwardFeedback',
          align: 'center',
          width: 150,
          render: (_, row) => (
            <ReportsFeedbackReceivedCell
              row={row}
              reviewCycle={reviewCycle}
              isAdminView
            />
          ),
        }
      : undefined,
    reviewCycle.selfReflectionCycleEnabled
      ? {
          title: selfReviewProductName,
          key: 'selfReflection',
          align: 'center',
          width: DEFAULT_COLUMN_WIDTH,
          render: (_, row) => (
            <AdminSelfReflectionCell
              row={row}
              reviewCycle={reviewCycle}
              isAdminView
            />
          ),
        }
      : undefined,
    reviewCycle.managerReflectionCycleEnabled
      ? {
          title: managerReviewProductName,
          key: 'managerReflection',
          align: 'center',
          width: DEFAULT_COLUMN_WIDTH,
          render: (_, row) => (
            <AdminManagerReflectionCell
              row={row}
              reviewCycle={reviewCycle}
              isAdminView
            />
          ),
        }
      : undefined,
    !disableCycleRelease &&
    ((reviewCycle.peerReviewCycleEnabled &&
      reviewCycle.peerReviewShareMode === ShareMode.SHARED) ||
      (reviewCycle.upwardReviewCycleEnabled &&
        reviewCycle.upwardReviewShareMode === ShareMode.SHARED) ||
      reviewCycle.managerReflectionCycleEnabled)
      ? {
          title: 'Shared',
          key: 'feedbackReleased',
          align: 'center',
          width: DEFAULT_COLUMN_WIDTH,
          render: (_, row) => (
            <ReviewsSharedCell
              row={row}
              reviewCycle={reviewCycle}
              isAdminView
            />
          ),
        }
      : undefined,
    {
      title: 'Actions',
      key: 'actions',
      align: 'center',
      width: DEFAULT_COLUMN_WIDTH,
      render: (_, row) => {
        return (
          <DashboardRowActionsMenu
            reviewCycle={reviewCycle}
            row={row}
            onChange={() => {
              void reloadDashboard();
              onChange();
            }}
          />
        );
      },
    },
  ].filter((item) => !!item) as ColumnsType<IReviewCycleDashboardRow>;

  const ItemLabel = styled(Text)`
    line-height: 40px;
  `;

  const handleRemoveAllParticipants = async () => {
    if (!(await confirm('Are you sure you want to remove all participants?'))) {
      return;
    }
    if (
      enableNewCycleScheduling &&
      reviewCycle.scheduleMode === ScheduleMode.SCHEDULED
    ) {
      void message.error(
        `Before removing all participants, this cycle must be unscheduled.`,
      );
      return;
    }

    try {
      await del(`/review-cycles/${reviewCycle.token}/participants/all`);
      void message.success('Success');
      onChange();
    } catch (error) {
      void message.error('Error');
    }
    void reloadDashboard();
    onChange();
  };

  const items: MenuProps['items'] = [
    {
      key: 'remove-all-participants',
      label: <ItemLabel>Remove all participants</ItemLabel>,
      disabled:
        !!reviewCycle.startedDate || reviewCycle.participants?.length === 0,
      onClick: () => {
        void handleRemoveAllParticipants();
      },
    },
  ];

  return (
    <Column>
      <Row gap={6}>
        <SelectParticipantFilter
          reviewCycle={reviewCycle}
          filter={filter}
          setFilter={setFilter}
          clearFilter={clearFilter}
        />
        <GrowingSpacer />
        {!reviewCycle.closedDate && (
          <Button
            onClick={() => {
              setShowAddParticipants(true);
            }}
          >
            Add participants
          </Button>
        )}
        <Dropdown menu={{ items }} trigger={['click']}>
          <Button>
            <MenuOutlined />
          </Button>
        </Dropdown>
        {contextHolder}
      </Row>
      <Spacer size={16} />
      <Table<IReviewCycleDashboardRow>
        columns={columns}
        dataSource={dashboardRows}
        pagination={pagination}
        locale={{
          emptyText: <Empty description="No participants" />,
        }}
        rowKey="token"
        tableLayout="auto"
        sticky={true}
      />
      {showAddParticipants && (
        <AddParticipantsModal
          reviewCycleToken={reviewCycle.token}
          onSave={handleAddParticipants}
          onCancel={() => {
            setShowAddParticipants(false);
          }}
        />
      )}
    </Column>
  );
};
