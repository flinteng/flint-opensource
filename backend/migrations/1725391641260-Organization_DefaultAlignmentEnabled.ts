import { MigrationInterface, QueryRunner } from 'typeorm';

export class OrganizationDefaultAlignmentEnabled1725391641260
  implements MigrationInterface
{
  name = 'OrganizationDefaultAlignmentEnabled1725391641260';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" ALTER COLUMN "journalAlignmentEnabled" SET DEFAULT true`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization" ALTER COLUMN "oneOnOnesAlignmentEnabled" SET DEFAULT true`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "organization" ALTER COLUMN "oneOnOnesAlignmentEnabled" SET DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE "organization" ALTER COLUMN "journalAlignmentEnabled" SET DEFAULT false`,
    );
  }
}
