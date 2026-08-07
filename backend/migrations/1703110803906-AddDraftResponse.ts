import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDraftResponse1703110803906 implements MigrationInterface {
  name = 'AddDraftResponse1703110803906';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "draft_response" ("token" character varying NOT NULL, "entityToken" character varying NOT NULL, "organizationToken" character varying NOT NULL, "questionToken" character varying, "text" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "deletedDate" TIMESTAMP, CONSTRAINT "PK_171a76a5e7ae24b26b1116f65f6" PRIMARY KEY ("token"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "draft_response"`);
  }
}
