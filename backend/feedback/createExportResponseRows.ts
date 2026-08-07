import { dateString } from '@shared/dateString';
import { mapByProp, mapByToken } from '@shared/mapByToken';
import { IQuestionSet } from '@shared/questionSets';
import {
  IQuestionResponse,
  isQuestionResponse,
} from '@shared/question_response';
import { isRatingQuestion } from '@shared/questions';
import { IReflectionResponse } from '@shared/reflections';
import { IExportResponseRow } from '@shared/review-cycles';
import { UserToken, UserTokenNameMap } from '@shared/types';
import humanparser from 'humanparser';
import { filter } from 'lodash';
import Mustache from 'mustache';

export const createExportResponseRows = (
  formName: string,
  questionSet: IQuestionSet,
  responses: Array<IQuestionResponse | IReflectionResponse>,
  receiverToken: UserToken,
  giverToken: UserToken,
  userNameMap: UserTokenNameMap,
  responseDate?: Date,
) => {
  const questionMap = mapByToken(questionSet.questions);
  const responseMap = mapByProp(responses, 'questionToken');
  const responseRows = filter(
    questionSet.sortedQuestions.map((questionToken, index) => {
      const question = questionMap.get(questionToken);
      const response = responseMap.get(questionToken);
      if (!response) {
        return null;
      }

      let responseText = isQuestionResponse(response)
        ? response.text
        : response.content;
      let responseValue: number;

      if (isRatingQuestion(question)) {
        responseValue = response.rating;
        if (responseValue) {
          const ratingOption = question.scale.find(
            (ratingOption) => ratingOption.value === responseValue,
          );
          responseText = ratingOption.label;
        }
      }
      const nameInfo = humanparser.parseName(userNameMap[receiverToken]);

      const responseRow: IExportResponseRow = {
        form: formName,
        participant: userNameMap[receiverToken],
        author: userNameMap[giverToken],
        questionNum: index + 1,
        questionText: Mustache.render(question.text, nameInfo),
        responseText,
        responseValue,
        responseDate: responseDate ? dateString(responseDate) : '',
      };
      return responseRow;
    }),
  );
  return responseRows;
};
