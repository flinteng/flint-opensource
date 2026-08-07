import { MigrationInterface, QueryRunner } from 'typeorm';

export class SurveyCycleAddOwnerToken1710861830233
  implements MigrationInterface
{
  name = 'SurveyCycleAddOwnerToken1710861830233';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD "ownerToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD CONSTRAINT "FK_5c9f04b79bd3fb6d276efd109ee" FOREIGN KEY ("ownerToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" DROP CONSTRAINT "FK_5c9f04b79bd3fb6d276efd109ee"`,
    );
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" DROP COLUMN "ownerToken"`,
    );
  }
}
