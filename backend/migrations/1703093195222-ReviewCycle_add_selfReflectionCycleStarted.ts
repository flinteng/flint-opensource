import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReviewCycleAddSelfReflectionCycleStarted1703093195222
  implements MigrationInterface
{
  name = 'ReviewCycleAddSelfReflectionCycleStarted1703093195222';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "selfReflectionCycleStarted" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "selfReflectionCycleStarted"`,
    );
  }
}
