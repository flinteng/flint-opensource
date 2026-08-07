import { MigrationInterface, QueryRunner } from 'typeorm';

export class BedrockRunCreate1728583658643 implements MigrationInterface {
  name = 'BedrockRunCreate1728583658643';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "bedrock_run" ("token" character varying NOT NULL, "organizationToken" character varying NOT NULL, "journal" jsonb, "journalSentAt" TIMESTAMP, "blocks" jsonb, "blocksSentAt" TIMESTAMP, "raw" character varying, "lastRun" TIMESTAMP, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "deletedDate" TIMESTAMP, "batchToken" character varying, "userToken" character varying, CONSTRAINT "PK_6bb957c8057276295b7d01db894" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "bedrock_run" ADD CONSTRAINT "fk_bedrock_run_organizationToken" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "bedrock_run" ADD CONSTRAINT "fk_bedrock_run_batchToken" FOREIGN KEY ("batchToken") REFERENCES "bedrock_batch"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "bedrock_run" ADD CONSTRAINT "fk_bedrock_run_user" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "bedrock_run" DROP CONSTRAINT "fk_bedrock_run_user"`,
    );
    await queryRunner.query(
      `ALTER TABLE "bedrock_run" DROP CONSTRAINT "fk_bedrock_run_batchToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "bedrock_run" DROP CONSTRAINT "fk_bedrock_run_organizationToken"`,
    );
  }
}
