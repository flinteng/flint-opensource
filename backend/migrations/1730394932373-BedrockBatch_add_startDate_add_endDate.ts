import { MigrationInterface, QueryRunner } from 'typeorm';

export class BedrockBatchAddStartDateAddEndDate1730394932373
  implements MigrationInterface
{
  name = 'BedrockBatchAddStartDateAddEndDate1730394932373';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "bedrock_batch" ADD "startDate" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "bedrock_batch" ADD "endDate" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "bedrock_batch" DROP COLUMN "endDate"`,
    );
    await queryRunner.query(
      `ALTER TABLE "bedrock_batch" DROP COLUMN "startDate"`,
    );
  }
}
