import { MigrationInterface, QueryRunner } from 'typeorm';

export class OneOnOneRelationshipAddScheduleUpdatedDate1717074318850
  implements MigrationInterface
{
  name = 'OneOnOneRelationshipAddScheduleUpdatedDate1717074318850';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "one_on_one_relationship" ADD "scheduleUpdatedDate" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization" ALTER COLUMN "opsCanImpersonate" SET DEFAULT true`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" ALTER COLUMN "opsCanImpersonate" SET DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one_relationship" DROP COLUMN "scheduleUpdatedDate"`,
    );
  }
}
