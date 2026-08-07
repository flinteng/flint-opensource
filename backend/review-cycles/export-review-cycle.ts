import { cycleEndDate } from '@backend/review-cycles/cycleEndDate';
import { cycleStartDate } from '@backend/review-cycles/cycleStartDate';
import { QuestionType } from '@shared/QuestionType';
import { dateString } from '@shared/dateString';
import { mapByToken } from '@shared/mapByToken';
import { IQuestion, isQuestionLabel } from '@shared/questions';
import {
  IReflection,
  IReflectionResponse,
  productDetails,
} from '@shared/reflections';
import { IReviewCycle } from '@shared/review-cycles';
import { IFeedback, IUser, UserMap } from '@shared/types';
import { renderReceiverQuestionText } from '@web/questions/renderReceiverQuestionText';
import { sortBy } from 'lodash';
import PDFDocument from 'pdfkit';

const PADDING = 30;
// RIGHT_PADDING is eye-balled to have the separator and background rectangles end just
// to the right of the text.
const RIGHT_PADDING = 40;
const LEFT_COLUMN_START = PADDING;

export function exportReviewCycle(
  reviewCycle: IReviewCycle,
  manager: IUser,
  participant: IUser,
  managerReview: IReflection | null,
  managerQuestions: IQuestion[] | null,
  selfReview: IReflection | null,
  selfQuestions: IQuestion[] | null,
  peerFeedback: IFeedback[] | null,
  peerQuestions: IQuestion[] | null,
  peerMap: UserMap | null,
  writableStream: any,
) {
  const doc = new PDFDocument({ layout: 'portrait' });

  function separator(y) {
    doc
      .moveTo(LEFT_COLUMN_START, y)
      .lineTo(doc.page.width - PADDING - RIGHT_PADDING, y)
      .stroke('#ccc');
  }

  function backgroundRect(y, textHeight) {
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
    // Reset the fill color for ensuing text.
    doc.fill(FONT_COLOR);
  }

  const FONT_COLOR = '#111';
  const QUESTION_PADDING = 6;
  const QUESTION_FONT_SIZE = 12;
  const QUESTION_BORDER_FILL_COLOR = '#EEE';
  const QUESTION_BORDER_PADDING_X = 4;
  const QUESTION_BORDER_PADDING_Y = 4;
  const QUESTION_BORDER_CORNER_RADIUS = 4;
  const RESPONSE_PADDING = 30;
  const RESPONSE_FONT_SIZE = 11;
  const COUNTERPART_QUESTION_PADDING = 10;
  const REVIEW_TITLE_FONT_SIZE = 18;
  const REVIEW_TITLE_PADDING = 18;
  const UNSUBMITTED_RESPONSE_TEXT = '<no response submitted>';

  function computeResponseHeight(
    question: IQuestion,
    response: IReflectionResponse,
  ): number {
    let totalHeight = 0;
    const questionText = renderReceiverQuestionText(question, participant.name);

    totalHeight +=
      doc.fontSize(QUESTION_FONT_SIZE).heightOfString(questionText) +
      QUESTION_PADDING;

    if (question.type === QuestionType.OPEN_ENDED) {
      totalHeight += doc
        .fontSize(RESPONSE_FONT_SIZE)
        .heightOfString(response?.content ?? UNSUBMITTED_RESPONSE_TEXT);
    } else if (
      question.type === QuestionType.RATING ||
      question.type === QuestionType.MULTIPLE_CHOICE
    ) {
      const selectedRatingLabel = question.scale.find(
        (r) => r.value === response?.rating,
      )?.label;
      doc
        .fontSize(RESPONSE_FONT_SIZE)
        .heightOfString(selectedRatingLabel ?? UNSUBMITTED_RESPONSE_TEXT);
    }
    totalHeight += RESPONSE_PADDING;

    return totalHeight;
  }

  function computeQuestionResponseHeight(
    question: IQuestion,
    text?: string,
    rating?: number,
  ): number {
    let totalHeight = 0;
    const questionText = renderReceiverQuestionText(question, participant.name);

    totalHeight +=
      doc.fontSize(QUESTION_FONT_SIZE).heightOfString(questionText) +
      QUESTION_PADDING;

    if (question.type === QuestionType.OPEN_ENDED) {
      totalHeight += doc.fontSize(RESPONSE_FONT_SIZE).heightOfString(text);
    } else if (
      question.type === QuestionType.RATING ||
      question.type === QuestionType.MULTIPLE_CHOICE
    ) {
      const selectedRatingLabel = question.scale.find(
        (r) => r.value === rating,
      )?.label;
      doc.fontSize(RESPONSE_FONT_SIZE).heightOfString(selectedRatingLabel);
    }
    totalHeight += RESPONSE_PADDING;

    return totalHeight;
  }

  function renderNoReview(
    title: string,
    noResponseText: string,
    x: number,
    y: number,
  ) {
    let offset = y;

    const titleHeight =
      doc.fontSize(REVIEW_TITLE_FONT_SIZE).heightOfString(title) +
      REVIEW_TITLE_PADDING;
    const noResponseTextHeight =
      doc
        .fontSize(RESPONSE_FONT_SIZE)
        .heightOfString(noResponseText, { oblique: true }) + RESPONSE_PADDING;

    if (offset + noResponseTextHeight + titleHeight > doc.page.maxY()) {
      offset = PADDING;
      doc.addPage();
    }

    doc.fontSize(REVIEW_TITLE_FONT_SIZE).text(title, LEFT_COLUMN_START, offset);
    offset += titleHeight;

    doc
      .fontSize(RESPONSE_FONT_SIZE)
      .text(noResponseText, x, offset, { oblique: true });
    offset += noResponseTextHeight;

    return offset;
  }

  // Returns the y offset after adding all the responses.
  // This method may add new pages.
  function renderReview(
    title: string,
    review: IReflection,
    sortedQuestions: IQuestion[],
    counterpartReview: IReflection,
    counterpartQuestions: IQuestion[],
    x: number,
    y: number,
  ): number {
    const answered = review.responses.filter((r) => !!r.content || !!r.rating);
    const sortedResponses = sortBy(answered, (response) =>
      sortedQuestions.findIndex((q) => q.token === response.questionToken),
    ).filter((r) => !isQuestionLabel(r.question));

    const hasCounterpartQuestions =
      counterpartQuestions?.some(
        (question) => question.counterpartQuestionToken,
      ) ||
      sortedQuestions?.some((question) => question.counterpartQuestionToken);

    let offset = y;

    // If the review has counterpart questions, suppress the review title as
    // the reviews are interleaved.
    if (!hasCounterpartQuestions) {
      const firstResponseHeight =
        sortedResponses.length > 0
          ? computeResponseHeight(
              sortedResponses[0].question,
              sortedResponses[0],
            )
          : 0;
      doc.fontSize(REVIEW_TITLE_FONT_SIZE);
      const titleHeight = doc.heightOfString(title) + REVIEW_TITLE_PADDING;
      if (offset + firstResponseHeight + titleHeight > doc.page.maxY()) {
        offset = PADDING;
        doc.addPage();
      }
      doc.text(title, LEFT_COLUMN_START, offset);
      offset += titleHeight;
    }

    for (const question of sortedQuestions) {
      const response = answered.find(
        (response) => response.questionToken === question.token,
      );
      const reverseCounterpartQuestion = counterpartQuestions?.find(
        (counterpartQuestion) =>
          counterpartQuestion.counterpartQuestionToken === question.token,
      );
      const reverseCounterpartResponse = counterpartReview?.responses.find(
        (counterpartResponse) =>
          counterpartResponse.questionToken ===
          reverseCounterpartQuestion?.token,
      );

      // Skip rendering this question if it has a counterpartQuestionToken, it
      // will get rendered with the counterpart question.
      if (!question.counterpartQuestionToken) {
        offset = renderQuestionResponse(review, question, response, x, offset);
      }

      // Render this question's counterpart question if one exists.
      if (reverseCounterpartQuestion) {
        offset += COUNTERPART_QUESTION_PADDING;
        offset = renderQuestionResponse(
          counterpartReview,
          reverseCounterpartQuestion,
          reverseCounterpartResponse,
          x,
          offset,
        );
      }

      offset += RESPONSE_PADDING;
    }

    return offset;
  }

  function renderQuestionResponse(
    review: IReflection,
    question: IQuestion,
    response: IReflectionResponse,
    x: number,
    y: number,
  ): number {
    let offset = y;
    const responseHeight = computeResponseHeight(question, response);
    if (offset + responseHeight > doc.page.maxY()) {
      offset = PADDING;
      doc.addPage();
    }

    const questionText = renderReceiverQuestionText(
      question,
      review.receiver.name,
    );
    doc.fontSize(QUESTION_FONT_SIZE);
    doc.text(questionText, x, offset);
    offset += doc.heightOfString(questionText) + QUESTION_PADDING;

    if (question.type === QuestionType.OPEN_ENDED) {
      // PDFDocument doesn't handle tabs well, convert them to spaces.
      const options = response?.content ? {} : { oblique: true };
      const content =
        response?.content?.replace(/\t/g, ' ')?.trim() ??
        UNSUBMITTED_RESPONSE_TEXT;
      doc.fontSize(RESPONSE_FONT_SIZE);
      const textHeight = doc.heightOfString(content);
      backgroundRect(offset, textHeight);
      doc.text(content, x, offset, options);
      offset += textHeight;
    } else if (
      question.type === QuestionType.RATING ||
      question.type === QuestionType.MULTIPLE_CHOICE
    ) {
      const options = response?.rating ? {} : { oblique: true };
      const selectedRatingLabel =
        question.scale
          .find((r) => r.value === response?.rating)
          ?.label?.trim() ?? UNSUBMITTED_RESPONSE_TEXT;
      doc.fontSize(RESPONSE_FONT_SIZE);
      const textHeight = doc.heightOfString(selectedRatingLabel);
      backgroundRect(offset, textHeight);
      doc.text(selectedRatingLabel, x, offset, options);
      offset += textHeight;
    }
    return offset;
  }

  // Returns the y offset after adding all the responses.
  // This method may add new pages.
  function renderFeedback(
    title: string,
    feedback: IFeedback,
    sortedQuestions: IQuestion[],
    recipient: IUser,
    x: number,
    y: number,
  ): number {
    const answered = feedback.responses.filter((r) => !!r.text || !!r.rating);
    const sortedResponses = sortBy(answered, (response) =>
      sortedQuestions.findIndex((q) => q.token === response.questionToken),
    );
    const questionMap = mapByToken(sortedQuestions);

    let offset = y;

    const firstResponseHeight =
      sortedResponses.length > 0
        ? computeQuestionResponseHeight(
            questionMap.get(sortedResponses[0].questionToken),
            sortedResponses[0].text,
            sortedResponses[0].rating,
          )
        : 0;

    doc.fill(FONT_COLOR);
    doc.fontSize(REVIEW_TITLE_FONT_SIZE);
    const titleHeight = doc.heightOfString(title) + REVIEW_TITLE_PADDING;
    if (offset + firstResponseHeight + titleHeight > doc.page.maxY()) {
      offset = PADDING;
      doc.addPage();
    }

    doc.text(title, LEFT_COLUMN_START, offset);
    offset += titleHeight;

    sortedResponses.forEach((response) => {
      const question = questionMap.get(response.questionToken);
      const responseHeight = computeQuestionResponseHeight(
        question,
        response.text,
        response.rating,
      );
      if (offset + responseHeight > doc.page.maxY()) {
        offset = PADDING;
        doc.addPage();
      }

      const questionText = renderReceiverQuestionText(question, recipient.name);
      doc.fontSize(QUESTION_FONT_SIZE);
      doc.text(questionText, x, offset);
      offset += doc.heightOfString(questionText) + QUESTION_PADDING;

      if (question.type === QuestionType.OPEN_ENDED) {
        // PDFDocument doesn't handle tabs well, convert them to spaces.
        const options = response?.text ? {} : { oblique: true };
        const content =
          response.text.replace(/\t/g, ' ')?.trim() ??
          UNSUBMITTED_RESPONSE_TEXT;
        doc.fontSize(RESPONSE_FONT_SIZE);
        const textHeight = doc.heightOfString(content);
        backgroundRect(offset, textHeight);
        doc.text(content, x, offset, options);
        offset += textHeight;
      } else if (
        question.type === QuestionType.RATING ||
        question.type === QuestionType.MULTIPLE_CHOICE
      ) {
        const options = response?.rating ? {} : { oblique: true };
        const selectedRatingLabel =
          question.scale
            .find((r) => r.value === response.rating)
            ?.label?.trim() ?? UNSUBMITTED_RESPONSE_TEXT;
        doc.fontSize(RESPONSE_FONT_SIZE);
        const textHeight = doc.heightOfString(selectedRatingLabel);
        backgroundRect(offset, textHeight);
        doc.text(selectedRatingLabel, x, offset, options);
        offset += textHeight;
      }
      offset += RESPONSE_PADDING;
    });

    return offset;
  }

  let currentOffset = PADDING + 25;
  const startDate = dateString(cycleStartDate(reviewCycle));
  const endDate = dateString(cycleEndDate(reviewCycle));

  // Add receiver's name as title.
  doc.fontSize(24);
  const nameHeight = doc.heightOfString(participant.name);
  doc.text(participant.name, LEFT_COLUMN_START, currentOffset);
  currentOffset += nameHeight + 12; // 12 margin.

  // Add review cycle name.
  doc.fontSize(14);
  const cycleNameHeight = doc.heightOfString(reviewCycle.name);
  doc.text(reviewCycle.name, LEFT_COLUMN_START, currentOffset);
  currentOffset += cycleNameHeight + 6; // 6 margin.

  // Add date range.
  doc.fontSize(11);
  const cycleInfo = `Dates: ${startDate} - ${endDate}\nManager: ${
    manager?.name ?? 'n/a'
  }`;
  const cycleInfoHeight = doc.heightOfString(cycleInfo, {
    oblique: true,
  });
  doc.text(cycleInfo, LEFT_COLUMN_START, currentOffset, {
    oblique: true,
  });
  currentOffset += cycleInfoHeight + 12; // 12 margin.

  separator(currentOffset);
  currentOffset += 1 + 18; // 18 margin.

  if (reviewCycle.selfReflectionCycleEnabled) {
    // Add self review title + responses.
    const selfReviewProduct = productDetails(
      reviewCycle.selfReflectionProductName,
    );
    const selfReviewTitle = `Self ${selfReviewProduct.titleCase}`;
    currentOffset =
      selfReview && selfReview.responses.length > 0 && selfQuestions
        ? renderReview(
            selfReviewTitle,
            selfReview,
            selfQuestions,
            managerReview,
            managerQuestions,
            LEFT_COLUMN_START,
            currentOffset,
          )
        : renderNoReview(
            selfReviewTitle,
            `Self ${selfReviewProduct.lowerCase} not submitted`,
            LEFT_COLUMN_START,
            currentOffset,
          );
  }

  if (reviewCycle.managerReflectionCycleEnabled) {
    // Add manager review title + responses.
    const managerReviewProduct = productDetails(
      reviewCycle.managerReviewProductName,
    );
    const managerReviewTitle = `Manager ${managerReviewProduct.titleCase}`;
    currentOffset =
      managerReview && managerReview.responses.length > 0 && managerQuestions
        ? renderReview(
            managerReviewTitle,
            managerReview,
            managerQuestions,
            selfReview,
            selfQuestions,
            LEFT_COLUMN_START,
            currentOffset,
          )
        : renderNoReview(
            managerReviewTitle,
            `Manager ${managerReviewProduct.lowerCase} not submitted`,
            LEFT_COLUMN_START,
            currentOffset,
          );
  }

  if (
    reviewCycle.peerReviewCycleEnabled &&
    peerFeedback &&
    peerFeedback.length > 0 &&
    peerQuestions
  ) {
    for (const feedback of peerFeedback) {
      const peerFeedbackTitle = `Peer Feedback from ${
        peerMap[feedback.giverToken].name
      }`;
      currentOffset = renderFeedback(
        peerFeedbackTitle,
        feedback,
        peerQuestions,
        participant,
        LEFT_COLUMN_START,
        currentOffset,
      );
    }
  }

  return new Promise((resolve) => {
    writableStream.on('finish', resolve);
    doc.pipe(writableStream);
    doc.end();
  });
}

export function exportUpwardFeedback(
  reviewCycle: IReviewCycle,
  participant: IUser,
  upwardFeedback: IFeedback[],
  upwardQuestions: IQuestion[],
  giverMap: UserMap,
  writableStream: any,
) {
  const doc = new PDFDocument({ layout: 'portrait' });

  const PADDING = 30;
  const RIGHT_PADDING = 40;
  const LEFT_COLUMN_START = PADDING;
  const FONT_COLOR = '#111';
  const QUESTION_PADDING = 6;
  const QUESTION_FONT_SIZE = 12;
  const QUESTION_BORDER_FILL_COLOR = '#EEE';
  const QUESTION_BORDER_PADDING_X = 4;
  const QUESTION_BORDER_PADDING_Y = 4;
  const QUESTION_BORDER_CORNER_RADIUS = 4;
  const RESPONSE_PADDING = 30;
  const RESPONSE_FONT_SIZE = 11;
  const REVIEW_TITLE_FONT_SIZE = 18;
  const REVIEW_TITLE_PADDING = 18;
  const UNSUBMITTED_RESPONSE_TEXT = '<no response submitted>';

  function separator(y) {
    doc
      .moveTo(LEFT_COLUMN_START, y)
      .lineTo(doc.page.width - PADDING - RIGHT_PADDING, y)
      .stroke('#ccc');
  }

  function backgroundRect(y, textHeight) {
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

  function computeQuestionResponseHeight(
    question: IQuestion,
    text?: string,
    rating?: number,
  ): number {
    let totalHeight = 0;
    const questionText = renderReceiverQuestionText(question, participant.name);
    totalHeight +=
      doc.fontSize(QUESTION_FONT_SIZE).heightOfString(questionText) +
      QUESTION_PADDING;
    if (question.type === QuestionType.OPEN_ENDED) {
      totalHeight += doc.fontSize(RESPONSE_FONT_SIZE).heightOfString(text);
    } else if (
      question.type === QuestionType.RATING ||
      question.type === QuestionType.MULTIPLE_CHOICE
    ) {
      const selectedRatingLabel = question.scale.find(
        (r) => r.value === rating,
      )?.label;
      doc.fontSize(RESPONSE_FONT_SIZE).heightOfString(selectedRatingLabel);
    }
    totalHeight += RESPONSE_PADDING;
    return totalHeight;
  }

  function renderFeedback(
    title: string,
    feedback: IFeedback,
    sortedQuestions: IQuestion[],
    recipient: IUser,
    x: number,
    y: number,
  ): number {
    const answered = feedback.responses.filter((r) => !!r.text || !!r.rating);
    const sortedResponses = sortBy(answered, (response) =>
      sortedQuestions.findIndex((q) => q.token === response.questionToken),
    );
    const questionMap = mapByToken(sortedQuestions);

    let offset = y;

    const firstResponseHeight =
      sortedResponses.length > 0
        ? computeQuestionResponseHeight(
            questionMap.get(sortedResponses[0].questionToken),
            sortedResponses[0].text,
            sortedResponses[0].rating,
          )
        : 0;

    doc.fill(FONT_COLOR);
    doc.fontSize(REVIEW_TITLE_FONT_SIZE);
    const titleHeight = doc.heightOfString(title) + REVIEW_TITLE_PADDING;
    if (offset + firstResponseHeight + titleHeight > doc.page.maxY()) {
      offset = PADDING;
      doc.addPage();
    }

    doc.text(title, LEFT_COLUMN_START, offset);
    offset += titleHeight;

    sortedResponses.forEach((response) => {
      const question = questionMap.get(response.questionToken);
      const responseHeight = computeQuestionResponseHeight(
        question,
        response.text,
        response.rating,
      );
      if (offset + responseHeight > doc.page.maxY()) {
        offset = PADDING;
        doc.addPage();
      }

      const questionText = renderReceiverQuestionText(question, recipient.name);
      doc.fontSize(QUESTION_FONT_SIZE);
      doc.text(questionText, x, offset);
      offset += doc.heightOfString(questionText) + QUESTION_PADDING;

      if (question.type === QuestionType.OPEN_ENDED) {
        const options = response?.text ? {} : { oblique: true };
        const content =
          response.text.replace(/\t/g, ' ')?.trim() ??
          UNSUBMITTED_RESPONSE_TEXT;
        doc.fontSize(RESPONSE_FONT_SIZE);
        const textHeight = doc.heightOfString(content);
        backgroundRect(offset, textHeight);
        doc.text(content, x, offset, options);
        offset += textHeight;
      } else if (
        question.type === QuestionType.RATING ||
        question.type === QuestionType.MULTIPLE_CHOICE
      ) {
        const options = response?.rating ? {} : { oblique: true };
        const selectedRatingLabel =
          question.scale
            .find((r) => r.value === response.rating)
            ?.label?.trim() ?? UNSUBMITTED_RESPONSE_TEXT;
        doc.fontSize(RESPONSE_FONT_SIZE);
        const textHeight = doc.heightOfString(selectedRatingLabel);
        backgroundRect(offset, textHeight);
        doc.text(selectedRatingLabel, x, offset, options);
        offset += textHeight;
      }
      offset += RESPONSE_PADDING;
    });

    return offset;
  }

  let currentOffset = PADDING + 25;
  const startDate = dateString(cycleStartDate(reviewCycle));
  const endDate = dateString(cycleEndDate(reviewCycle));

  doc.fontSize(24);
  const nameHeight = doc.heightOfString(participant.name);
  doc.text(participant.name, LEFT_COLUMN_START, currentOffset);
  currentOffset += nameHeight + 12;

  doc.fontSize(14);
  const cycleNameHeight = doc.heightOfString(reviewCycle.name);
  doc.text(reviewCycle.name, LEFT_COLUMN_START, currentOffset);
  currentOffset += cycleNameHeight + 6;

  doc.fontSize(11);
  const cycleInfo = `Dates: ${startDate} - ${endDate}`;
  const cycleInfoHeight = doc.heightOfString(cycleInfo, { oblique: true });
  doc.text(cycleInfo, LEFT_COLUMN_START, currentOffset, { oblique: true });
  currentOffset += cycleInfoHeight + 12;

  separator(currentOffset);
  currentOffset += 1 + 18;

  if (upwardFeedback.length === 0) {
    doc
      .fontSize(RESPONSE_FONT_SIZE)
      .text('No upward feedback submitted', LEFT_COLUMN_START, currentOffset, {
        oblique: true,
      });
  } else {
    for (const feedback of upwardFeedback) {
      const title = `Upward Feedback from ${
        giverMap[feedback.giverToken].name
      }`;
      currentOffset = renderFeedback(
        title,
        feedback,
        upwardQuestions,
        participant,
        LEFT_COLUMN_START,
        currentOffset,
      );
    }
  }

  return new Promise((resolve) => {
    writableStream.on('finish', resolve);
    doc.pipe(writableStream);
    doc.end();
  });
}
