import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPerformanceSummary1724266087125 implements MigrationInterface {
  name = 'AddPerformanceSummary1724266087125';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "performance_summary" ("token" character varying NOT NULL, "name" character varying, "startDate" character varying NOT NULL, "endDate" character varying NOT NULL, "organizationToken" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "deletedDate" TIMESTAMP, "userToken" character varying, CONSTRAINT "PK_57c8367c438ce95c2bab0714c29" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "performance_summary_response" ("token" character varying NOT NULL, "questionToken" character varying NOT NULL, "prompt" character varying NOT NULL, "response" character varying NOT NULL, "organizationToken" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "summaryToken" character varying, "completionToken" character varying, CONSTRAINT "REL_4db1fa9bb88613c39db863fba0" UNIQUE ("completionToken"), CONSTRAINT "PK_75a6a7e67d8aebaa7e2d8f15132" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "performance_summary" ADD CONSTRAINT "FK_093723334ab88734f0bf5f2b246" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "performance_summary_response" ADD CONSTRAINT "FK_71201e5d85827dd776afe12d7af" FOREIGN KEY ("summaryToken") REFERENCES "performance_summary"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "performance_summary_response" ADD CONSTRAINT "FK_4db1fa9bb88613c39db863fba03" FOREIGN KEY ("completionToken") REFERENCES "chat_completion"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "performance_summary_response" DROP CONSTRAINT "FK_4db1fa9bb88613c39db863fba03"`,
    );
    await queryRunner.query(
      `ALTER TABLE "performance_summary_response" DROP CONSTRAINT "FK_71201e5d85827dd776afe12d7af"`,
    );
    await queryRunner.query(
      `ALTER TABLE "performance_summary" DROP CONSTRAINT "FK_093723334ab88734f0bf5f2b246"`,
    );
    await queryRunner.query(`DROP TABLE "performance_summary_response"`);
    await queryRunner.query(`DROP TABLE "performance_summary"`);
  }
}
