import { MigrationInterface, QueryRunner } from 'typeorm';

export class BedrockRunAddPrompt1728940701353 implements MigrationInterface {
  name = 'BedrockRunAddPrompt1728940701353';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "bedrock_run" ADD "prompt" jsonb`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "bedrock_run" DROP COLUMN "prompt"`);
  }
}
