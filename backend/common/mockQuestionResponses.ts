import { QuestionType } from '@shared/QuestionType';
import { IQuestionResponse } from '@shared/question_response';
import { IQuestion } from '@shared/questions';
import { sample } from 'lodash';

export const mockQuestionResponses = (
  questions: IQuestion[],
  baseResponseAttrs: Partial<IQuestionResponse>,
) => {
  return questions.map((question) =>
    mockQuestionResponse(question, baseResponseAttrs),
  );
};
export const mockQuestionResponse = (
  question: IQuestion,
  baseResponseAttrs: Partial<IQuestionResponse>,
): IQuestionResponse => {
  if (question.type === QuestionType.OPEN_ENDED) {
    return {
      ...baseResponseAttrs,
      questionToken: question.token,
      text: sample(mockResponses),
    } as any;
  } else if (question.type === QuestionType.RATING) {
    return {
      ...baseResponseAttrs,
      questionToken: question.token,
      rating: sample([1, 2, 3, 4, 5]),
    } as any;
  }
};

export const mockResponses = [
  'Your attention to detail in the project was commendable, leading to a polished and professional outcome.',
  "I appreciate your proactive communication, which greatly contributed to the team's success.",
  'Your ability to collaborate and adapt to different team dynamics is a valuable asset.',
  'The way you handled challenges with a positive attitude had a positive impact on team morale.',
  'Your creative approach to problem-solving brought fresh perspectives to our discussions.',
  'I admire your commitment to meeting tight deadlines without compromising the quality of your work.',
  'Your presentation skills are impressive, making complex ideas easy for the team to grasp.',
  'Your willingness to take on additional responsibilities did not go unnoticed and was greatly appreciated.',
  'Your contributions during team meetings were insightful and demonstrated a deep understanding of the subject matter.',
  'The clarity in your written communication made it easy for everyone to follow your ideas.',
  'Your constructive criticism and feedback were invaluable in refining our project.',
  'You showed great initiative in taking the lead on certain tasks, demonstrating strong leadership qualities.',
  'Your ability to remain calm under pressure positively influenced the entire team during challenging moments.',
  'Your commitment to continuous learning and improvement is inspiring to the rest of the team.',
  'The way you actively seek and incorporate feedback reflects your dedication to personal and professional growth.',
  'Your teamwork and willingness to support colleagues, even outside your direct responsibilities, are commendable.',
  'I appreciate the thorough research you conducted, providing a solid foundation for our decision-making process.',
  'Your positive and inclusive attitude creates a welcoming environment for collaboration.',
  'Your contributions to the team consistently align with our goals, demonstrating a strong sense of purpose.',
  'Your ability to navigate ambiguity and find solutions in complex situations is a valuable asset to the team.',
  'Consider providing more context in your communications to ensure everyone fully understands the background of the topic.',
  'While your ideas are creative, try to explore alternative solutions to broaden the scope of possibilities.',
  'It would be beneficial to enhance your time management skills to ensure timely completion of tasks.',
  'Consider actively seeking input from quieter team members to ensure diverse perspectives are heard.',
  'In future projects, focus on balancing the big picture with attention to finer details for a comprehensive approach.',
  "Work on incorporating a variety of communication styles to cater to different team members' preferences.",
  'Consider developing your technical skills further to contribute even more effectively to our projects.',
  'Explore opportunities to mentor or share your knowledge with team members to foster a collaborative learning environment.',
  'Think about setting clear expectations at the beginning of projects to avoid misunderstandings later on.',
  'Consider seeking feedback from peers on your own performance to identify areas for improvement.',
];
