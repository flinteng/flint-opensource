import { IUserListRow } from '@shared/users';
import { leftCell, leftHeading } from '@shared/xlsx';
import * as XLSX from 'xlsx-js-style';
import { WritingOptions } from 'xlsx-js-style';

export const generateExportUserListXlsx = (userListRows: IUserListRow[]) => {
  const workbook = XLSX.utils.book_new();
  const rows = [];
  addUsersSection(rows, userListRows);
  const worksheet = XLSX.utils.aoa_to_sheet(rows);

  // Set the column widths.
  worksheet['!cols'] = [{ wch: 25 }, { wch: 25 }, { wch: 25 }, { wch: 25 }];

  const sheetName = 'Employees';
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

  const opts: WritingOptions = {
    bookType: 'xlsx',
    bookSST: false,
    type: 'array',
  };
  const xlsxContent = XLSX.write(workbook, opts);
  return xlsxContent;
};

const addUsersSection = (rows: object[], userListRows: IUserListRow[]) => {
  rows.push([
    leftHeading('Employee Name'),
    leftHeading('Employee Email'),
    leftHeading('Manager Name'),
    leftHeading('Manager Email'),
  ]);
  for (const userListRow of userListRows) {
    rows.push([
      leftCell(userListRow.name),
      leftCell(userListRow.email),
      leftCell(userListRow.managerName),
      leftCell(userListRow.managerEmail),
    ]);
  }
  rows.push([]);
};
