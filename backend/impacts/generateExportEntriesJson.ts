import { IExportEntryRow } from '@shared/impacts';

export const generateExportEntriesJson = (
  exportEntryRows: IExportEntryRow[],
) => {
  return JSON.stringify(exportEntryRows, null, 2);
};
