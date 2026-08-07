import { MigrationInterface, QueryRunner } from 'typeorm';

export class SurveyCycleAddType1725488159715 implements MigrationInterface {
  name = 'SurveyCycleAddType1725488159715';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "survey_cycle" ADD "type" character varying NOT NULL DEFAULT 'BASIC'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "survey_cycle" DROP COLUMN "type"`);
  }
}
