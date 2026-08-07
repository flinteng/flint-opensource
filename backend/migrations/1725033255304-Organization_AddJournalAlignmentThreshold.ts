import { MigrationInterface, QueryRunner } from 'typeorm';

export class OrganizationAddJournalAlignmentThreshold1725033255304
  implements MigrationInterface
{
  name = 'OrganizationAddJournalAlignmentThreshold1725033255304';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" ADD "journalAlignmentThreshold" integer`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" DROP COLUMN "journalAlignmentThreshold"`,
    );
  }
}
