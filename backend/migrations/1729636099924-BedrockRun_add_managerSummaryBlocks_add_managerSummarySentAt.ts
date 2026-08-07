import { MigrationInterface, QueryRunner } from 'typeorm';

export class BedrockRunAddManagerSummaryBlocksAddManagerSummarySentAt1729636099924
  implements MigrationInterface
{
  name =
    'BedrockRunAddManagerSummaryBlocksAddManagerSummarySentAt1729636099924';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "bedrock_run" ADD "managerSummaryBlocks" jsonb`,
    );
    await queryRunner.query(
      `ALTER TABLE "bedrock_run" ADD "managerSummarySentAt" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "bedrock_run" DROP COLUMN "managerSummarySentAt"`,
    );
    await queryRunner.query(
      `ALTER TABLE "bedrock_run" DROP COLUMN "managerSummaryBlocks"`,
    );
  }
}
