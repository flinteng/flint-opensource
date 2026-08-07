import { dateString } from '@shared/dateString';
import { ExportEntriesFormat, IExportEntriesRequest } from '@shared/impacts';
import { UserToken } from '@shared/types';
import { useAuth } from '@web/auth/useAuth';
import { useLocalStorage } from '@web/common/useLocalStorage';
import { SelectDate } from '@web/components/SelectDate';
import { Column } from '@web/components/layout';
import { Text } from '@web/components/typography';
import { Modal, message } from 'antd';
import { addDays, format, previousSaturday, subDays } from 'date-fns';
import * as React from 'react';

import { SelectExportEntriesFormat } from './SelectExportEntriesFormat';

export const ExportEntriesModal: React.FC<{
  open: boolean;
  onCancel: () => void;
  onSubmit: (data: IExportEntriesRequest) => void;
  userTokens: UserToken[];
}> = ({ open, onCancel, onSubmit, userTokens }) => {
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [exportEntriesFormat, setExportEntriesFormat] =
    useLocalStorage<ExportEntriesFormat>(
      'exportEntriesFormat',
      ExportEntriesFormat.JSON,
    );
  const [startDate, setStartDate] = useLocalStorage(
    'exportEntriesStartDate',
    format(previousSaturday(subDays(new Date(), 6)), 'yyyy-MM-dd'),
  );
  const [endDate, setEndDate] = useLocalStorage(
    'exportEntriesEndDate',
    format(previousSaturday(addDays(new Date(), 1)), 'yyyy-MM-dd'),
  );

  const handleClose = () => {
    setIsSubmitting(false);
    onCancel();
  };

  const handleOk = async () => {
    setIsSubmitting(true);
    try {
      const data: IExportEntriesRequest = {
        startDate: new Date(`${startDate}`),
        endDate: new Date(`${endDate}`),
        userTokens,
        exportEntriesFormat,
      };
      await onSubmit(data);
    } catch (error) {
      void message.error('Error');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (userTokens.length > 1) {
    throw new Error('Not supported yet');
  }

  const userTokenParam =
    userTokens.length === 1 && userTokens[0] === user.token
      ? ''
      : `&user=${userTokens}`;

  return (
    <Modal
      title="Export Entries"
      open={open}
      onOk={() => {
        void handleOk();
      }}
      afterClose={handleClose}
      confirmLoading={isSubmitting}
      onCancel={onCancel}
      width="340px"
      okText={
        <a
          href={`${
            process.env.API_ROOT ?? ''
          }/api/impacts/export/entries?start=${dateString(
            startDate,
          )}&end=${dateString(
            endDate,
          )}&format=${exportEntriesFormat}${userTokenParam}`}
          target="_blank"
          rel="noreferrer"
        >
          Export
        </a>
      }
      okButtonProps={{
        disabled:
          isSubmitting || !exportEntriesFormat || userTokens.length === 0,
      }}
    >
      <Column gap={12}>
        <Column gap={6}>
          <Text>Start Date</Text>
          <SelectDate
            disabled={isSubmitting}
            value={startDate}
            onChange={setStartDate}
          />
        </Column>
        <Column gap={6}>
          <Text>End Date</Text>
          <SelectDate
            disabled={isSubmitting}
            value={endDate}
            onChange={setEndDate}
          />
        </Column>
        <Column gap={6}>
          <Text>Export Format</Text>
          <SelectExportEntriesFormat
            value={exportEntriesFormat}
            disabled={isSubmitting}
            onChange={setExportEntriesFormat}
          />
        </Column>
      </Column>
    </Modal>
  );
};
