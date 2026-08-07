import { MigrationInterface, QueryRunner } from 'typeorm';

export class OrganizationAddAlignmentSettings1725040697572
  implements MigrationInterface
{
  name = 'OrganizationAddAlignmentSettings1725040697572';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" ADD "journalAlignmentEnabled" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization" ADD "oneOnOnesAlignmentEnabled" boolean NOT NULL DEFAULT false`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" DROP COLUMN "oneOnOnesAlignmentEnabled"`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization" DROP COLUMN "journalAlignmentEnabled"`,
    );
  }
}
