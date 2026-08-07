import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReviewCycleAddManagerReflectionCycleStarted1703016971018
  implements MigrationInterface
{
  name = 'ReviewCycleAddManagerReflectionCycleStarted1703016971018';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "managerReflectionCycleStarted" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "managerReflectionCycleStarted"`,
    );
  }
}
