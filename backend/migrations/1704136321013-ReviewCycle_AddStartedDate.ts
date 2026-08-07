import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReviewCycleAddStartedDate1704136321013
  implements MigrationInterface
{
  name = 'ReviewCycleAddStartedDate1704136321013';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "startedDate" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "startedDate"`,
    );
  }
}
