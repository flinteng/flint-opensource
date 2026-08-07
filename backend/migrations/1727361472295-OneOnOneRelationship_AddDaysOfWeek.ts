import { MigrationInterface, QueryRunner } from 'typeorm';

export class OneOnOneRelationshipAddDaysOfWeek1727361472295
  implements MigrationInterface
{
  name = 'OneOnOneRelationshipAddDaysOfWeek1727361472295';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "one_on_one_relationship" ADD "daysOfWeek" integer array`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "one_on_one_relationship" DROP COLUMN "daysOfWeek"`,
    );
  }
}
