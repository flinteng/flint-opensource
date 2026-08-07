import { MigrationInterface, QueryRunner } from 'typeorm';

export class SuggestedEntryAddOrganizationToken1691765360826
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "suggested_entry" ADD "organizationToken" character varying DEFAULT NULL CONSTRAINT fk_suggested_entry_organizationToken REFERENCES organization (token) ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "suggested_entry" DROP COLUMN "organizationToken"`,
    );
  }
}
