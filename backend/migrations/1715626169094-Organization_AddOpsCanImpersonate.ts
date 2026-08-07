import { MigrationInterface, QueryRunner } from 'typeorm';

export class OrganizationAddOpsCanImpersonate1715626169094
  implements MigrationInterface
{
  name = 'OrganizationAddOpsCanImpersonate1715626169094';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" ADD "opsCanImpersonate" boolean NOT NULL DEFAULT false`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" DROP COLUMN "opsCanImpersonate"`,
    );
  }
}
