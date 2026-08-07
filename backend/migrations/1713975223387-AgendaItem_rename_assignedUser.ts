import { MigrationInterface, QueryRunner } from 'typeorm';

export class AgendaItemRenameAssignedUser1713975223387
  implements MigrationInterface
{
  name = 'AgendaItemRenameAssignedUser1713975223387';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "agenda_item" DROP CONSTRAINT "FK_48097ae0d804af9292e784c7391"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agenda_item" RENAME COLUMN "assignedUserToken" TO "userToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agenda_item" ADD CONSTRAINT "FK_ec0164a138909a1dba408ec7040" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "agenda_item" DROP CONSTRAINT "FK_ec0164a138909a1dba408ec7040"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agenda_item" RENAME COLUMN "userToken" TO "assignedUserToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agenda_item" ADD CONSTRAINT "FK_48097ae0d804af9292e784c7391" FOREIGN KEY ("assignedUserToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
