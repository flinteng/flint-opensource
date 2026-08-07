import { MigrationInterface, QueryRunner } from 'typeorm';

export class SurveyAddOrganizationToken1685652332433
  implements MigrationInterface
{
  name = 'SurveyAddOrganizationToken1685652332433';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "survey" ADD "organizationToken" character varying NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "survey" DROP COLUMN "organizationToken"`,
    );
  }
}
