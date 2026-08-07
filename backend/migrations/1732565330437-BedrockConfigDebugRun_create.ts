import { MigrationInterface, QueryRunner } from 'typeorm';

export class BedrockConfigDebugRunCreate1732565330437
  implements MigrationInterface
{
  name = 'BedrockConfigDebugRunCreate1732565330437';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "bedrock_config_debug_run" ("token" character varying NOT NULL, "organizationToken" character varying NOT NULL, "startDate" TIMESTAMP NOT NULL, "endDate" TIMESTAMP NOT NULL, "report" jsonb NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "deletedDate" TIMESTAMP, CONSTRAINT "PK_9eb19aaf8d0d5eaa8b404f6cdb9" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "bedrock_config_debug_run" ADD CONSTRAINT "fk_bedrock_config_debug_run_organizationToken" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "bedrock_config_debug_run" DROP CONSTRAINT "fk_bedrock_config_debug_run_organizationToken"`,
    );
    await queryRunner.query(`DROP TABLE "bedrock_config_debug_run"`);
  }
}
