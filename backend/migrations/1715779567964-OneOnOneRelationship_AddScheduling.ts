import { MigrationInterface, QueryRunner } from 'typeorm';

export class OneOnOneRelationshipAddScheduling1715779567964
  implements MigrationInterface
{
  name = 'OneOnOneRelationshipAddScheduling1715779567964';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "one_on_one_relationship" ADD "startDate" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one_relationship" ADD "schedule" character varying NOT NULL DEFAULT 'AD_HOC'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "one_on_one_relationship" DROP COLUMN "schedule"`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one_relationship" DROP COLUMN "startDate"`,
    );
  }
}
