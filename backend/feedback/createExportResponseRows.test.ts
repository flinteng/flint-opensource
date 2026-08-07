import { generateToken } from '@backend/common/generateToken';
import { QuestionType } from '@shared/QuestionType';
import { IQuestionSet } from '@shared/questionSets';
import { IQuestionResponse } from '@shared/question_response';
import {
  IOpenEndedQuestion,
  IQuestion,
  IRatingQuestion,
  QuestionToken,
} from '@shared/questions';
import { RatingScale } from '@shared/rating_scales';
import { UserMapItem, UserToken } from '@shared/types';
import randomstring from 'randomstring';

import { createExportResponseRows } from './createExportResponseRows';

describe('createExportResponseRows', () => {
  test('Single open-ended question', () => {
    const receiver = mock.user();
    const giver = mock.user();
    const questionSet = mock.questionSet([mock.openEnded('Why?')]);
    const responses: IQuestionResponse[] = [
      mock.response(questionSet.questions[0].token, 'Why not'),
    ];
    const userNameMap = mock.userNameMap([receiver, giver]);

    const responseRows = createExportResponseRows(
      'Test Form',
      questionSet,
      responses,
      receiver.token,
      giver.token,
      userNameMap,
      new Date('2025-04-09'),
    );

    expect(responseRows).toHaveLength(1);
    expect(responseRows[0]).toEqual({
      author: giver.name,
      form: 'Test Form',
      participant: receiver.name,
      questionNum: 1,
      questionText: questionSet.questions[0].text,
      responseText: responses[0].text,
      responseValue: undefined,
      responseDate: '2025-04-09',
    });
  });

  test('Single rating question', () => {
    const receiver = mock.user();
    const giver = mock.user();
    const ratingQuestion = mock.rating('Pick one:', [
      { label: 'One', value: 1 },
      { label: 'Two', value: 2 },
      { label: 'Three', value: 3 },
      { label: 'Four', value: 4 },
      { label: 'Five', value: 5 },
    ]);
    const openEndedQuestion = mock.openEnded('Why?');
    const questionSet = mock.questionSet([ratingQuestion, openEndedQuestion]);
    const responses: IQuestionResponse[] = [
      mock.response(openEndedQuestion.token, 'Because'),
      mock.response(ratingQuestion.token, undefined, 5),
    ];
    const userNameMap = mock.userNameMap([receiver, giver]);

    const responseRows = createExportResponseRows(
      'Test Form',
      questionSet,
      responses,
      receiver.token,
      giver.token,
      userNameMap,
      new Date('2025-04-09'),
    );

    expect(responseRows).toHaveLength(2);
    expect(responseRows[0]).toEqual({
      author: giver.name,
      form: 'Test Form',
      participant: receiver.name,
      questionNum: 1,
      questionText: ratingQuestion.text,
      responseText: ratingQuestion.scale[4].label,
      responseValue: ratingQuestion.scale[4].value,
      responseDate: '2025-04-09',
    });
    expect(responseRows[1]).toEqual({
      author: giver.name,
      form: 'Test Form',
      participant: receiver.name,
      questionNum: 2,
      questionText: openEndedQuestion.text,
      responseText: responses[0].text,
      responseValue: undefined,
      responseDate: '2025-04-09',
    });
  });

  test('Multiple mixed questions', () => {
    const receiver = mock.user();
    const giver = mock.user();
    const question = mock.rating('Pick one:', [
      { label: 'One', value: 1 },
      { label: 'Two', value: 2 },
      { label: 'Three', value: 3 },
      { label: 'Four', value: 4 },
      { label: 'Five', value: 5 },
    ]);
    const questionSet = mock.questionSet([question]);
    const responses: IQuestionResponse[] = [
      mock.response(questionSet.questions[0].token, undefined, 3),
    ];
    const userNameMap = mock.userNameMap([receiver, giver]);

    const responseRows = createExportResponseRows(
      'Test Form',
      questionSet,
      responses,
      receiver.token,
      giver.token,
      userNameMap,
      new Date('2025-04-09'),
    );

    expect(responseRows).toHaveLength(1);
    expect(responseRows[0]).toEqual({
      author: giver.name,
      form: 'Test Form',
      participant: receiver.name,
      questionNum: 1,
      questionText: questionSet.questions[0].text,
      responseText: question.scale[2].label,
      responseValue: question.scale[2].value,
      responseDate: '2025-04-09',
    });
  });
});

const mock = {
  userNameMap: (users: UserMapItem[]) => {
    const map: Record<UserToken, string> = {};
    for (const user of users) {
      map[user.token] = user.name;
    }
    return map;
  },
  user: () =>
    ({
      token: generateToken('u_')(),
      name: `${randomstring.generate(6)} ${randomstring.generate(8)}`,
    } as UserMapItem),
  openEnded: (text: string) =>
    ({
      token: generateToken('q_')(),
      type: QuestionType.OPEN_ENDED,
      text,
    } as IOpenEndedQuestion),
  rating: (text: string, scale: RatingScale) =>
    ({
      token: generateToken('q_')(),
      type: QuestionType.RATING,
      text,
      scale,
    } as IRatingQuestion),
  questionSet: (questions: IQuestion[]) => {
    const sortedQuestions = questions.map((question) => question.token);
    return {
      token: generateToken('qs')(),
      questions,
      sortedQuestions,
    } as IQuestionSet;
  },
  response: (questionToken: QuestionToken, text?: string, rating?: number) => {
    const response: IQuestionResponse = {
      token: generateToken('qr_')(),
      questionToken,
      text,
      rating,
    } as any;
    return response;
  },
};
