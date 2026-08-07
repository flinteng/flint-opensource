import { SurveyCycle } from '@backend/surveys/survey-cycle.entity';
import { QuestionToken } from '@shared/questions';
import { MigrationInterface, QueryRunner } from 'typeorm';

export class SurveyCycleBackfillSortedSections1725386113304
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const repository = queryRunner.manager.getRepository(SurveyCycle);

    const surveys = await repository.find({
      relations: {
        questions: true,
      },
    });

    for (const survey of surveys) {
      const questionPositions: Record<QuestionToken, number> =
        survey.questions.reduce((positions, question) => {
          positions[question.token] = question.position;
          return positions;
        }, {});

      survey.sortedSections = survey.questions
        .map((q) => q.token)
        .sort((q1, q2) => {
          return questionPositions[q1] - questionPositions[q2];
        });
    }

    await repository.save(surveys);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // can not be safely reversed.
  }
}
