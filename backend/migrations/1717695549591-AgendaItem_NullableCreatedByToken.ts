import { MigrationInterface, QueryRunner } from 'typeorm';

export class AgendaItemNullableCreatedByToken1717695549591
  implements MigrationInterface
{
  name = 'AgendaItemNullableCreatedByToken1717695549591';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "action_item" DROP CONSTRAINT "FK_9bc8347f006ee21cd2c3daa82b5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "action_item" ALTER COLUMN "createdByToken" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "agenda_item" DROP CONSTRAINT "FK_5d2a73aca5c84fc1539ce226872"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agenda_item" ALTER COLUMN "createdByToken" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "action_item" ADD CONSTRAINT "FK_9bc8347f006ee21cd2c3daa82b5" FOREIGN KEY ("createdByToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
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
      `ALTER TABLE "action_item" DROP CONSTRAINT "FK_9bc8347f006ee21cd2c3daa82b5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agenda_item" ALTER COLUMN "createdByToken" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "agenda_item" ADD CONSTRAINT "FK_5d2a73aca5c84fc1539ce226872" FOREIGN KEY ("createdByToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "action_item" ALTER COLUMN "createdByToken" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "action_item" ADD CONSTRAINT "FK_9bc8347f006ee21cd2c3daa82b5" FOREIGN KEY ("createdByToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
