import { Feedback } from '@backend/feedback/feedback.entity';
import { In, MigrationInterface, QueryRunner } from 'typeorm';

export class FeedbackDelete1694535237444 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const results = await queryRunner.query(
      'SELECT * FROM impact WHERE "deletedDate" IS NOT NULL',
    );
    const deletedImpactTokens = results.map((result) => result.token);
    const feedbackRepository = queryRunner.manager.getRepository(Feedback);
    await feedbackRepository.softDelete({
      entityToken: In(deletedImpactTokens),
    });
  }

  // eslint-disable-next-line @typescript-eslint/no-empty-function
  public async down(queryRunner: QueryRunner): Promise<void> {}
}
