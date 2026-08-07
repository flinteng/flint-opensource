import { MigrationInterface, QueryRunner } from 'typeorm';

export class BedrockConfigurationAddChannelIds1728324602116
  implements MigrationInterface
{
  name = 'BedrockConfigurationAddChannelIds1728324602116';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "bedrock_configuration" ADD "channelIds" character varying array NOT NULL DEFAULT '{}'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "bedrock_configuration" DROP COLUMN "channelIds"`,
    );
  }
}
