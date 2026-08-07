import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReactionAdd1686077701911 implements MigrationInterface {
  name = 'ReactionAdd1686077701911';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "reaction" ("id" SERIAL NOT NULL, "userToken" character varying NOT NULL, "entityToken" character varying NOT NULL, "emoji" character varying NOT NULL, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_41fbb346da22da4df129f14b11e" PRIMARY KEY ("id"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "reaction"`);
  }
}
