import { MigrationInterface, QueryRunner } from 'typeorm';

export class BedrockEnrollmentAddLinearNameAddJiraName1731965919179
  implements MigrationInterface
{
  name = 'BedrockEnrollmentAddLinearNameAddJiraName1731965919179';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "bedrock_enrollment" ADD "linearName" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "bedrock_enrollment" ADD "jiraName" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "bedrock_enrollment" DROP COLUMN "jiraName"`,
    );
    await queryRunner.query(
      `ALTER TABLE "bedrock_enrollment" DROP COLUMN "linearName"`,
    );
  }
}
