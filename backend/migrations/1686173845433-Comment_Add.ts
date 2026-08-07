import { MigrationInterface, QueryRunner } from 'typeorm';

export class CommentAdd1686173845433 implements MigrationInterface {
  name = 'CommentAdd1686173845433';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "comment" ("token" character varying NOT NULL, "authorToken" character varying NOT NULL, "entityToken" character varying NOT NULL, "text" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_0a1888c3ae610e15ca855c5e43b" PRIMARY KEY ("token"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "comment"`);
  }
}
