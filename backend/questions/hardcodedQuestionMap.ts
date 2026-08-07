import {
  managerReviewQuestionSets,
  obsoleteManagerFeedbackRequestQuestionSets,
  obsoleteReflectionQuestionSets,
  peerFeedbackRequestQuestionSets,
  selfReviewQuestionSets,
} from '@backend/question_sets/hardCodedQuestionSets';
import { QuestionType } from '@shared/QuestionType';
import {
  IQuestion,
  QuestionToken,
  feedbackRequestQuestions,
  impactOpportunityQuestion,
  impactStrengthQuestion,
} from '@shared/questions';
import { isEqual } from 'lodash';

// Questions that we have to keep around
// since they have responses but that
// we no longer want inside a question list.
const DELETED_QUESTIONS: IQuestion[] = [
  {
    token: 'q_madebymary_2024_06_h1_examples',
    type: QuestionType.OPEN_ENDED,
    text: 'Share 1-2 specific examples that support your rating.',
    required: true,
  },
];

type QuestionMap = Record<QuestionToken, IQuestion>;
/**
 * @deprecated DO NOT USE THIS
 */
export const hardcodedQuestionMap: QuestionMap = {};
const addQuestionsToMap = (questionsToAdd: IQuestion[]) => {
  for (const question of questionsToAdd) {
    // This should be one of the only acceptable place to use hardcodedQuestionMap
    const existingQuestion = hardcodedQuestionMap[question.token];
    if (existingQuestion && !isEqual(question, existingQuestion)) {
      throw new Error(
        `Duplicate question does not match.\nExisting Question:\n${JSON.stringify(
          existingQuestion,
        )}\nNew Question:\n${JSON.stringify(question)}`,
      );
    }
    hardcodedQuestionMap[question.token] = question;
  }
};
addQuestionsToMap(feedbackRequestQuestions);
addQuestionsToMap(
  obsoleteManagerFeedbackRequestQuestionSets.flatMap(
    (template) => template.questions,
  ),
);
addQuestionsToMap(
  peerFeedbackRequestQuestionSets.flatMap((template) => template.questions),
);
addQuestionsToMap(DELETED_QUESTIONS);
addQuestionsToMap(
  obsoleteReflectionQuestionSets.flatMap((template) => template.questions),
);
addQuestionsToMap(
  managerReviewQuestionSets.flatMap((template) => template.questions),
);
addQuestionsToMap(
  selfReviewQuestionSets.flatMap((template) => template.questions),
);
addQuestionsToMap([impactStrengthQuestion, impactOpportunityQuestion]);
