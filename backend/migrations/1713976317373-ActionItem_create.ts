import { MigrationInterface, QueryRunner } from 'typeorm';

export class ActionItemCreate1713976317373 implements MigrationInterface {
  name = 'ActionItemCreate1713976317373';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "action_item" ("token" character varying NOT NULL, "text" character varying NOT NULL, "organizationToken" character varying NOT NULL, "userToken" character varying NOT NULL, "completedDate" TIMESTAMP, "createdDate" TIMESTAMP NOT NULL DEFAULT now(), "updatedDate" TIMESTAMP NOT NULL DEFAULT now(), "deletedDate" TIMESTAMP, CONSTRAINT "PK_3c80d455421263f50fd73674d6a" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "action_item" ADD CONSTRAINT "FK_da472d5ecdfd10dec9060b34408" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "action_item" ADD CONSTRAINT "fk_action_item_organizationToken" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "action_item" DROP CONSTRAINT "fk_action_item_organizationToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "action_item" DROP CONSTRAINT "FK_da472d5ecdfd10dec9060b34408"`,
    );
    await queryRunner.query(`DROP TABLE "action_item"`);
  }
}
