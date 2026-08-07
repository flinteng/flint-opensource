import { ExportEntriesFormat } from '@shared/impacts';
import { Select } from 'antd';
import * as React from 'react';

interface ReportOption {
  label: string;
  value: ExportEntriesFormat;
}
export const SelectExportEntriesFormat: React.FC<{
  value: ExportEntriesFormat;
  disabled: boolean;
  onChange: (type: ExportEntriesFormat) => void;
}> = ({ value, disabled, onChange }) => {
  const options: ReportOption[] = [
    {
      label: 'JSON',
      value: ExportEntriesFormat.JSON,
    },
    {
      label: 'XLSX',
      value: ExportEntriesFormat.XLSX,
    },
  ];

  return (
    <Select
      disabled={disabled}
      options={options}
      value={value}
      onChange={onChange}
    />
  );
};
