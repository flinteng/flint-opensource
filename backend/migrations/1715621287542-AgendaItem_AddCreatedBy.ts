import { MigrationInterface, QueryRunner } from 'typeorm';

export class AgendaItemAddCreatedBy1715621287542 implements MigrationInterface {
  name = 'AgendaItemAddCreatedBy1715621287542';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "agenda_item" DROP CONSTRAINT "FK_ec0164a138909a1dba408ec7040"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agenda_item" RENAME COLUMN "userToken" TO "createdByToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agenda_item" ADD CONSTRAINT "FK_5d2a73aca5c84fc1539ce226872" FOREIGN KEY ("createdByToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "agenda_item" DROP CONSTRAINT "FK_5d2a73aca5c84fc1539ce226872"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agenda_item" RENAME COLUMN "createdByToken" TO "userToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agenda_item" ADD CONSTRAINT "FK_ec0164a138909a1dba408ec7040" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
