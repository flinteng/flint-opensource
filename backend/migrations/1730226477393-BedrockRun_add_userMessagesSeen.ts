import { MigrationInterface, QueryRunner } from 'typeorm';

export class BedrockRunAddUserMessagesSeen1730226477393
  implements MigrationInterface
{
  name = 'BedrockRunAddUserMessagesSeen1730226477393';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "bedrock_run" ADD "userMessagesSeen" integer`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "bedrock_run" DROP COLUMN "userMessagesSeen"`,
    );
  }
}
