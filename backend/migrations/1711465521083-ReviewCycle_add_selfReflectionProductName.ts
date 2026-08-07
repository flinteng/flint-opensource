import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReviewCycleAddSelfReflectionProductName1711465521083
  implements MigrationInterface
{
  name = 'ReviewCycleAddSelfReflectionProductName1711465521083';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "selfReflectionProductName" character varying NOT NULL DEFAULT 'REVIEW'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "selfReflectionProductName"`,
    );
  }
}
