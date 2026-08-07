import { IExportResponseRow } from '@shared/review-cycles';
import { createObjectCsvStringifier } from 'csv-writer';

export const generateExportResponsesCsv = (
  responseRows: IExportResponseRow[],
) => {
  const csvStringifier = createObjectCsvStringifier({
    header: [
      { id: 'form', title: 'Form' },
      { id: 'participant', title: 'Participant' },
      { id: 'author', title: 'Author' },
      { id: 'questionNum', title: 'Question #' },
      { id: 'questionText', title: 'Question Text' },
      { id: 'responseText', title: 'Response Text' },
      { id: 'responseValue', title: 'Response Value' },
      { id: 'responseDate', title: 'Response Date' },
    ],
  });

  const csvContent =
    csvStringifier.getHeaderString() +
    csvStringifier.stringifyRecords(responseRows);
  return csvContent;
};
