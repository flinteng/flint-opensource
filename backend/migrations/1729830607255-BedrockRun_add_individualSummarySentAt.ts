import { MigrationInterface, QueryRunner } from 'typeorm';

export class BedrockRunAddIndividualSummarySentAt1729830607255
  implements MigrationInterface
{
  name = 'BedrockRunAddIndividualSummarySentAt1729830607255';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "bedrock_run" ADD "individualSummarySentAt" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "bedrock_run" DROP COLUMN "individualSummarySentAt"`,
    );
  }
}
