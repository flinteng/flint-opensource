import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReviewCycleBackfillSelfReflectionQuestionSetToken1705011233771
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            update review_cycle
            set "selfReflectionQuestionSetToken" = 'rqs_ffix_self'
            where "selfReflectionQuestionSetToken" IS NULL;
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // can not be safely reversed.
  }
}
