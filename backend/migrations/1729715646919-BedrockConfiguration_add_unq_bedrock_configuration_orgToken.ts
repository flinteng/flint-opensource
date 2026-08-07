import { MigrationInterface, QueryRunner } from 'typeorm';

export class BedrockConfigurationAddUnqBedrockConfigurationOrgToken1729715646919
  implements MigrationInterface
{
  name = 'BedrockConfigurationAddUnqBedrockConfigurationOrgToken1729715646919';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE UNIQUE INDEX "unq_bedrock_configuration_orgToken" ON "bedrock_configuration" ("organizationToken") WHERE "deletedDate" IS NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "public"."unq_bedrock_configuration_orgToken"`,
    );
  }
}
