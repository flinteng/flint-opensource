import { MigrationInterface, QueryRunner } from 'typeorm';

export class BedrockRunAddReport1729802235186 implements MigrationInterface {
  name = 'BedrockRunAddReport1729802235186';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "bedrock_run" ADD "report" jsonb`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "bedrock_run" DROP COLUMN "report"`);
  }
}
