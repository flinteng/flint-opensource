import { MigrationInterface, QueryRunner } from 'typeorm';

export class BedrockConfigurationEnabledAtNullable1728069546311
  implements MigrationInterface
{
  name = 'BedrockConfigurationEnabledAtNullable1728069546311';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "bedrock_configuration" ALTER COLUMN "enabledAt" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "bedrock_configuration" ALTER COLUMN "enabledAt" SET NOT NULL`,
    );
  }
}
