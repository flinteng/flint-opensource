import { MigrationInterface, QueryRunner } from 'typeorm';

export class BedrockConfigurationAddEnrollmentLimit1728242819035
  implements MigrationInterface
{
  name = 'BedrockConfigurationAddEnrollmentLimit1728242819035';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "bedrock_configuration" ADD "enrollmentLimit" integer NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "bedrock_configuration" DROP COLUMN "enrollmentLimit"`,
    );
  }
}
