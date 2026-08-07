import { MigrationInterface, QueryRunner } from 'typeorm';

export class BedrockRunAddMessagesSeenAddPullRequestsSeen1729197302146
  implements MigrationInterface
{
  name = 'BedrockRunAddMessagesSeenAddPullRequestsSeen1729197302146';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "bedrock_run" ADD "messagesSeen" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "bedrock_run" ADD "pullRequestsSeen" integer`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "bedrock_run" DROP COLUMN "pullRequestsSeen"`,
    );
    await queryRunner.query(
      `ALTER TABLE "bedrock_run" DROP COLUMN "messagesSeen"`,
    );
  }
}
