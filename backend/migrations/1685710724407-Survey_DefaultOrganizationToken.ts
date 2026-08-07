import { MigrationInterface, QueryRunner } from 'typeorm';

export class SurveyDefaultOrganizationToken1685710724407
  implements MigrationInterface
{
  name = 'SurveyDefaultOrganizationToken1685710724407';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "survey" ALTER COLUMN "organizationToken" SET DEFAULT 'o_global'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "survey" ALTER COLUMN "organizationToken" DROP DEFAULT`,
    );
  }
}
