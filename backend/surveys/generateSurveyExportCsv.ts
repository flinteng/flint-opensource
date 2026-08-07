import {
  IExportIndividualResponseRow,
  IExportQualitativeResponseRow,
  IExportRatingResponseRow,
  IExportTrendQuestion,
} from '@shared/surveys';
import { createObjectCsvStringifier } from 'csv-writer';

export const generateExportRatingsCsv = (
  responseRows: IExportRatingResponseRow[],
) => {
  const csvStringifier = createObjectCsvStringifier({
    header: [
      { id: 'questionNum', title: 'Question #' },
      { id: 'questionText', title: 'Question' },
      { id: 'responseCountTotal', title: 'Total' },
      { id: 'responseCount1', title: '1' },
      { id: 'responseCount2', title: '2' },
      { id: 'responseCount3', title: '3' },
      { id: 'responseCount4', title: '4' },
      { id: 'responseCount5', title: '5' },
      { id: 'responseAverage', title: 'Average' },
    ],
  });

  const csvContent =
    csvStringifier.getHeaderString() +
    csvStringifier.stringifyRecords(responseRows);
  return csvContent;
};

export const generateExportQualitativeCsv = (
  responseRows: IExportQualitativeResponseRow[],
) => {
  const csvStringifier = createObjectCsvStringifier({
    header: [
      { id: 'questionNum', title: 'Question #' },
      { id: 'questionText', title: 'Question' },
      { id: 'responseText', title: 'Response' },
    ],
  });

  const csvContent =
    csvStringifier.getHeaderString() +
    csvStringifier.stringifyRecords(responseRows);
  return csvContent;
};

export const generateExportIndividualCsv = (
  responseRows: IExportIndividualResponseRow[],
) => {
  const csvStringifier = createObjectCsvStringifier({
    header: [
      { id: 'participant', title: 'Participant' },
      { id: 'questionNum', title: 'Question #' },
      { id: 'questionText', title: 'Question Text' },
      { id: 'responseRating', title: 'Response Rating' },
      { id: 'responseText', title: 'Response Text' },
    ],
  });

  const csvContent =
    csvStringifier.getHeaderString() +
    csvStringifier.stringifyRecords(responseRows);
  return csvContent;
};

export const generateExportTrendsCsv = (
  trendQuestions: IExportTrendQuestion[],
) => {
  let csvContent = '';
  for (const trendQuestion of trendQuestions) {
    csvContent += trendQuestion.questionText + '\n';

    const csvStringifier = createObjectCsvStringifier({
      header: [
        { id: 'surveyDate', title: 'Survey Date' },
        { id: 'averageRating', title: 'Average Rating' },
        { id: 'responseCount', title: 'Response Count' },
        { id: 'participantCount', title: 'Participant Count' },
      ],
    });

    csvContent +=
      csvStringifier.getHeaderString() +
      csvStringifier.stringifyRecords(trendQuestion.rows) +
      '\n';
  }

  return csvContent;
};
