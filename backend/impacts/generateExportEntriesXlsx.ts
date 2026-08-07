import { IExportEntryRow } from '@shared/impacts';
import { leftCell, leftHeading } from '@shared/xlsx';
import * as XLSX from 'xlsx-js-style';
import { WritingOptions } from 'xlsx-js-style';

export const generateExportEntriesXlsx = (
  exportEntryRows: IExportEntryRow[],
) => {
  const workbook = XLSX.utils.book_new();

  const rows = [];

  // Add header row.
  rows.push([
    leftHeading('Token'),
    leftHeading('User'),
    leftHeading('Date'),
    leftHeading('Title'),
    leftHeading('Description'),
    leftHeading('URL'),
  ]);
  for (const exportEntryRow of exportEntryRows) {
    rows.push([
      leftCell(exportEntryRow.token),
      leftCell(exportEntryRow.user),
      leftCell(exportEntryRow.date),
      leftCell(exportEntryRow.title),
      leftCell(exportEntryRow.description),
      leftCell(exportEntryRow.url),
    ]);
  }

  const worksheet = XLSX.utils.aoa_to_sheet(rows);

  // Set the column widths.
  worksheet['!cols'] = [
    { wch: 11 },
    { wch: 13 },
    { wch: 10 },
    { wch: 25 },
    { wch: 60 },
    { wch: 20 },
  ];

  const sheetName = 'Entries';
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

  const opts: WritingOptions = {
    bookType: 'xlsx',
    bookSST: false,
    type: 'array',
  };
  const xlsxContent = XLSX.write(workbook, opts);
  return xlsxContent;
};
