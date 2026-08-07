import { MigrationInterface, QueryRunner } from 'typeorm';

export class BedrockConfigurationCreate1727827740712
  implements MigrationInterface
{
  name = 'BedrockConfigurationCreate1727827740712';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "bedrock_configuration" ("token" character varying NOT NULL, "organizationToken" character varying NOT NULL, "enabledAt" TIMESTAMP NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "deletedDate" TIMESTAMP, CONSTRAINT "PK_e1703b9b8b0d284843ee93e1998" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "bedrock_configuration" ADD CONSTRAINT "fk_bedrock_configuration_organizationToken" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "bedrock_configuration" DROP CONSTRAINT "fk_bedrock_configuration_organizationToken"`,
    );
    await queryRunner.query(`DROP TABLE "bedrock_configuration"`);
  }
}
