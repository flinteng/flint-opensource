import { IEngagementSummary, ISurveyCycle } from '@shared/surveys';
import {
  centerCell,
  centerHeading,
  dateCell,
  italicBlueCell,
  italicCell,
  leftCell,
  leftHeading,
  percentCell,
  rateCell,
  titleCell,
} from '@shared/xlsx';
import { format } from 'date-fns';
import * as XLSX from 'xlsx-js-style';
import { WritingOptions } from 'xlsx-js-style';

export const generateExportEngagementXlsx = (
  summaries: IEngagementSummary[],
  survey: ISurveyCycle,
  minimumSubmissionCountForTextResponses: number,
) => {
  const workbook = XLSX.utils.book_new();

  for (const summary of summaries) {
    const rows = [];
    addTitleSection(rows, survey, summary.managerName);
    if (summary.participantSummary) {
      addParticipationSection(rows, summary, summary.managerName);
    }
    let merges: MergeRange[] = [];
    if (summary.questionSummaries) {
      addQuestionResultsSection(rows, summary);
      merges = addTextResponsesSection(
        rows,
        summary,
        minimumSubmissionCountForTextResponses,
      );
    }

    const worksheet = XLSX.utils.aoa_to_sheet(rows);

    // Set the column widths.
    worksheet['!cols'] = [
      { wch: 35 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
    ];

    // Add cell merges for text responses
    if (merges.length > 0) {
      worksheet['!merges'] = merges;
    }

    const sheetName = summary.managerName ?? 'All Participants';
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  }

  const opts: WritingOptions = {
    bookType: 'xlsx',
    bookSST: false,
    type: 'array',
  };
  const xlsxContent = XLSX.write(workbook, opts);
  return xlsxContent;
};

const addTitleSection = (
  rows: object[],
  survey: ISurveyCycle,
  managerName?: string,
) => {
  rows.push([
    titleCell(managerName ? `Results for ${managerName}` : survey.name),
  ]);
  if (survey.startedDate && survey.endedDate) {
    const formatString = `MMMM d, yyyy`;
    rows.push([
      dateCell(
        `${format(survey.startedDate, formatString)} - ${format(
          survey.endedDate,
          formatString,
        )}`,
      ),
    ]);
  }
  rows.push([]);
};

const addParticipationSection = (
  rows: object[],
  summary: IEngagementSummary,
  managerName?: string,
) => {
  rows.push([
    leftHeading('Participation'),
    centerHeading('Submitted'),
    centerHeading('Total'),
    centerHeading('Rate'),
  ]);
  rows.push([
    leftCell(managerName ? `${managerName}'s Team` : 'All Participants'),
    centerCell(summary.participantSummary.totalSubmissions),
    centerCell(summary.participantSummary.totalParticipants),
    rateCell(summary.participantSummary.percentParticipation),
  ]);
  rows.push([]);
};

const addQuestionResultsSection = (
  rows: object[],
  summary: IEngagementSummary,
) => {
  rows.push([
    leftHeading('Question'),
    centerHeading('Percentage Score'),
    centerHeading('Population'),
    centerHeading('Favorable'),
    centerHeading('Neutral'),
    centerHeading('Unfavorable'),
  ]);
  for (const questionSummary of summary.questionSummaries) {
    // Only add to this section if it's a rating question (has percentages)
    if (
      questionSummary.percentFavorable !== undefined ||
      questionSummary.percentNeutral !== undefined ||
      questionSummary.percentUnfavorable !== undefined
    ) {
      rows.push([
        leftCell(questionSummary.questionText),
        rateCell(questionSummary.percentFavorable),
        centerCell(questionSummary.totalSubmissions),
        percentCell(questionSummary.percentFavorable),
        percentCell(questionSummary.percentNeutral),
        percentCell(questionSummary.percentUnfavorable),
      ]);
    }
  }
  rows.push([]);
};

interface MergeRange {
  s: { r: number; c: number };
  e: { r: number; c: number };
}

const addTextResponsesSection = (
  rows: object[],
  summary: IEngagementSummary,
  minimumSubmissionCountForTextResponses: number,
): MergeRange[] => {
  const merges: MergeRange[] = [];

  // Filter questions that have any text responses
  const questionsWithTextResponses = summary.questionSummaries.filter(
    (q) => q.textResponses && q.textResponses.length > 0,
  );

  if (questionsWithTextResponses.length === 0) {
    return merges;
  }

  // Add 'Responses' header (4 cells with bottom border, not merged)
  rows.push([
    leftHeading('Responses'),
    leftHeading(''),
    leftHeading(''),
    leftHeading(''),
  ]);

  // Check if total submissions meets the minimum threshold
  const totalSubmissions = summary.participantSummary?.totalSubmissions || 0;
  if (totalSubmissions < minimumSubmissionCountForTextResponses) {
    // Show message about minimum submissions required
    const messageRow = rows.length;
    const message = `At least ${minimumSubmissionCountForTextResponses} submissions are required to include individual responses.`;
    rows.push([italicCell(message), '', '', '']);
    merges.push({ s: { r: messageRow, c: 0 }, e: { r: messageRow, c: 3 } });
    rows.push(['']);
    return merges;
  }

  for (const questionSummary of questionsWithTextResponses) {
    // Add question text in italics and blue (merged across 4 cells)
    const questionRow = rows.length;
    rows.push([italicBlueCell(questionSummary.questionText), '', '', '']);
    merges.push({ s: { r: questionRow, c: 0 }, e: { r: questionRow, c: 3 } });

    // Sort text responses alphabetically and add each one (merged across 4 cells)
    const sortedResponses = [...(questionSummary.textResponses || [])].sort(
      (a, b) => a.localeCompare(b),
    );
    for (const textResponse of sortedResponses) {
      const responseRow = rows.length;
      rows.push([leftCell(textResponse), '', '', '']);
      merges.push({ s: { r: responseRow, c: 0 }, e: { r: responseRow, c: 3 } });
    }

    // Add empty row between questions
    rows.push([]);
  }

  // Add a blank line at the end of the Responses section
  rows.push(['']);
  return merges;
};
