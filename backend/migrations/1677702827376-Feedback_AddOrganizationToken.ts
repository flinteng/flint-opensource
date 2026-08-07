import { MigrationInterface, QueryRunner } from 'typeorm';

export class FeedbackAddOrganizationToken1677702827376
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback" ALTER COLUMN "organizationToken" SET NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "feedback" ALTER COLUMN "organizationToken" DROP NOT NULL`,
    );
  }
}
