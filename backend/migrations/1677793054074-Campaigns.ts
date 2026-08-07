import { MigrationInterface, QueryRunner } from 'typeorm';

export class Campaigns1677793054074 implements MigrationInterface {
  name = 'Campaigns1677793054074';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "campaign" ("token" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "endedDate" TIMESTAMP, "questionToken" character varying NOT NULL, "organizationToken" character varying NOT NULL, CONSTRAINT "PK_6320a3d4de147590a3f5a7ab99c" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "rating_score" ("token" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "questionToken" character varying NOT NULL, "organizationToken" character varying NOT NULL, "userToken" character varying NOT NULL, "score" integer NOT NULL, "sourceFeedbackCount" integer NOT NULL, "campaignToken" character varying, CONSTRAINT "PK_dc82c1af84664ed45b4c2a83bb6" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "task" ADD "campaignToken" character varying`,
    );
    await queryRunner.query(
      `ALTER TABLE "task" ADD CONSTRAINT "FK_b93934b645355adf84acea4407c" FOREIGN KEY ("campaignToken") REFERENCES "campaign"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "rating_score" ADD CONSTRAINT "FK_46d380437de8601f5e7b217c781" FOREIGN KEY ("campaignToken") REFERENCES "campaign"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "rating_score" DROP CONSTRAINT "FK_46d380437de8601f5e7b217c781"`,
    );
    await queryRunner.query(
      `ALTER TABLE "task" DROP CONSTRAINT "FK_b93934b645355adf84acea4407c"`,
    );
    await queryRunner.query(`ALTER TABLE "task" DROP COLUMN "campaignToken"`);
    await queryRunner.query(`DROP TABLE "rating_score"`);
    await queryRunner.query(`DROP TABLE "campaign"`);
  }
}
