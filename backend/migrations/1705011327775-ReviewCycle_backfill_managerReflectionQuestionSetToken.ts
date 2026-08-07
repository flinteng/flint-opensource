import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReviewCycleBackfillManagerReflectionQuestionSetToken1705011327775
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
                update review_cycle
                set "managerReflectionQuestionSetToken" = 'rqs_ffix_mgr'
                where "managerReflectionQuestionSetToken" IS NULL;
            `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // can not be safely reversed.
  }
}
