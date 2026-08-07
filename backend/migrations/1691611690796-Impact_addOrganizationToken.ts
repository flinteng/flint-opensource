import { MigrationInterface, QueryRunner } from 'typeorm';

export class ImpactAddOrganizationToken1691611690796
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "impact" ADD "organizationToken" character varying DEFAULT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "impact" DROP COLUMN "organizationToken"`,
    );
  }
}
