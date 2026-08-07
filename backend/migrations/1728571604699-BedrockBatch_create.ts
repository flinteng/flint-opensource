import { MigrationInterface, QueryRunner } from 'typeorm';

export class BedrockBatchCreate1728571604699 implements MigrationInterface {
  name = 'BedrockBatchCreate1728571604699';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "bedrock_batch" ("token" character varying NOT NULL, "organizationToken" character varying NOT NULL, "jobData" jsonb NOT NULL, "type" character varying NOT NULL, "lastRun" TIMESTAMP, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "deletedDate" TIMESTAMP, CONSTRAINT "PK_4bd0e22fd26433663b47096eefa" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "bedrock_batch" ADD CONSTRAINT "fk_bedrock_batch_organizationToken" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "bedrock_batch" DROP CONSTRAINT "fk_bedrock_batch_organizationToken"`,
    );
    await queryRunner.query(`DROP TABLE "bedrock_batch"`);
  }
}
