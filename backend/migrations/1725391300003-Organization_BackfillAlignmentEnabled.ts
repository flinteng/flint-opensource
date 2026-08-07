import { MigrationInterface, QueryRunner } from 'typeorm';

export class OrganizationBackfillAlignmentEnabled1725391300003
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'UPDATE "organization" SET "journalAlignmentEnabled" = true, "oneOnOnesAlignmentEnabled" = true',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {}
}
