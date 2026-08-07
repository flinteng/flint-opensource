import { QuestionType } from '@shared/QuestionType';
import { formatDate } from '@shared/formatDate';
import { mapByToken } from '@shared/mapByToken';
import { IQuestionResponse } from '@shared/question_response';
import { IQuestion } from '@shared/questions';
import { ISurveyCycle, isSurveySectionType } from '@shared/surveys';
import { IUser } from '@shared/types';
import PDFDocument from 'pdfkit';

const PADDING = 30;
const RIGHT_PADDING = 40;
const LEFT_COLUMN_START = PADDING;
const FONT_COLOR = '#111';
const QUESTION_FONT_SIZE = 12;
const QUESTION_PADDING = 6;
const QUESTION_BORDER_FILL_COLOR = '#EEE';
const QUESTION_BORDER_PADDING_X = 4;
const QUESTION_BORDER_PADDING_Y = 4;
const QUESTION_BORDER_CORNER_RADIUS = 4;
const RESPONSE_FONT_SIZE = 11;
const RESPONSE_PADDING = 18;
const UNSUBMITTED_RESPONSE_TEXT = '<no response submitted>';

export function exportSurveyParticipant(
  surveyCycle: ISurveyCycle,
  participant: IUser,
  responses: IQuestionResponse[],
  writableStream: any,
) {
  const doc = new PDFDocument({ layout: 'portrait' });

  function separator(y: number) {
    doc
      .moveTo(LEFT_COLUMN_START, y)
      .lineTo(doc.page.width - PADDING - RIGHT_PADDING, y)
      .stroke('#ccc');
  }

  function backgroundRect(y: number, textHeight: number) {
    doc
      .roundedRect(
        LEFT_COLUMN_START - QUESTION_BORDER_PADDING_X,
        y - QUESTION_BORDER_PADDING_Y,
        doc.page.width -
          PADDING * 2 -
          RIGHT_PADDING +
          QUESTION_BORDER_PADDING_X,
        textHeight + QUESTION_BORDER_PADDING_Y,
        QUESTION_BORDER_CORNER_RADIUS,
      )
      .fill(QUESTION_BORDER_FILL_COLOR);
    doc.fill(FONT_COLOR);
  }

  function renderQuestion(
    question: IQuestion,
    response: IQuestionResponse | undefined,
    y: number,
  ): number {
    let offset = y;

    doc.fontSize(QUESTION_FONT_SIZE);
    const questionTextHeight = doc.heightOfString(question.text);
    if (offset + questionTextHeight + RESPONSE_PADDING > doc.page.maxY()) {
      offset = PADDING;
      doc.addPage();
    }

    doc.text(question.text, LEFT_COLUMN_START, offset);
    offset += questionTextHeight + QUESTION_PADDING;

    doc.fontSize(RESPONSE_FONT_SIZE);

    if (question.type === QuestionType.OPEN_ENDED) {
      const content =
        response?.text?.replace(/\t/g, ' ')?.trim() ??
        UNSUBMITTED_RESPONSE_TEXT;
      const options = response?.text ? {} : { oblique: true };
      const textHeight = doc.heightOfString(content);
      if (offset + textHeight > doc.page.maxY()) {
        offset = PADDING;
        doc.addPage();
      }
      backgroundRect(offset, textHeight);
      doc.text(content, LEFT_COLUMN_START, offset, options);
      offset += textHeight;
    } else if (
      question.type === QuestionType.RATING ||
      question.type === QuestionType.MULTIPLE_CHOICE
    ) {
      const selectedLabel =
        question.scale
          ?.find((r) => r.value === response?.rating)
          ?.label?.trim() ?? UNSUBMITTED_RESPONSE_TEXT;
      const options = response?.rating !== undefined ? {} : { oblique: true };
      const textHeight = doc.heightOfString(selectedLabel);
      if (offset + textHeight > doc.page.maxY()) {
        offset = PADDING;
        doc.addPage();
      }
      backgroundRect(offset, textHeight);
      doc.text(selectedLabel, LEFT_COLUMN_START, offset, options);
      offset += textHeight;
    }

    return offset + RESPONSE_PADDING;
  }

  const responsesByQuestionToken: Record<string, IQuestionResponse> = {};
  for (const response of responses) {
    if (response.questionToken) {
      responsesByQuestionToken[response.questionToken] = response;
    }
  }

  let currentOffset = PADDING + 25;

  doc.fontSize(24);
  const nameHeight = doc.heightOfString(participant.name);
  doc.text(participant.name, LEFT_COLUMN_START, currentOffset);
  currentOffset += nameHeight + 12;

  doc.fontSize(14);
  const cycleNameHeight = doc.heightOfString(surveyCycle.name);
  doc.text(surveyCycle.name, LEFT_COLUMN_START, currentOffset);
  currentOffset += cycleNameHeight + 6;

  if (surveyCycle.startedDate) {
    doc.fontSize(11);
    const dateInfo = `Date: ${formatDate(surveyCycle.startedDate)}`;
    const dateInfoHeight = doc.heightOfString(dateInfo, { oblique: true });
    doc.text(dateInfo, LEFT_COLUMN_START, currentOffset, { oblique: true });
    currentOffset += dateInfoHeight + 12;
  }

  separator(currentOffset);
  currentOffset += 1 + 18;

  const questionMap = mapByToken(surveyCycle.questions);
  for (const sectionToken of surveyCycle.sortedSections) {
    if (isSurveySectionType(sectionToken)) {
      continue;
    }
    const question = questionMap.get(sectionToken);
    if (!question) {
      continue;
    }
    const response = responsesByQuestionToken[question.token];
    currentOffset = renderQuestion(question, response, currentOffset);
  }

  return new Promise<void>((resolve) => {
    writableStream.on('finish', resolve);
    doc.pipe(writableStream);
    doc.end();
  });
}
