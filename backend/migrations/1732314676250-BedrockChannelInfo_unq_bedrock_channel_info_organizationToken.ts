import { MigrationInterface, QueryRunner } from 'typeorm';

export class BedrockChannelInfoUnqBedrockChannelInfoOrganizationToken1732314676250
  implements MigrationInterface
{
  name =
    'BedrockChannelInfoUnqBedrockChannelInfoOrganizationToken1732314676250';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE UNIQUE INDEX "unq_bedrock_channel_info_organizationToken" ON "bedrock_channel_info" ("organizationToken") WHERE "deletedDate" IS NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "public"."unq_bedrock_channel_info_organizationToken"`,
    );
  }
}
