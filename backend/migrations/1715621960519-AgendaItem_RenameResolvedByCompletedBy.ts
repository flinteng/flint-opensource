import { MigrationInterface, QueryRunner } from 'typeorm';

export class AgendaItemRenameResolvedByCompletedBy1715621960519
  implements MigrationInterface
{
  name = 'AgendaItemRenameResolvedByCompletedBy1715621960519';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "agenda_item" DROP CONSTRAINT "FK_d9b40b434500995f33f89f8551d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agenda_item" RENAME COLUMN "resolvedByToken" TO "completedByToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agenda_item" ADD CONSTRAINT "FK_7cde2e42ea3334ba0216e4e3161" FOREIGN KEY ("completedByToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "agenda_item" DROP CONSTRAINT "FK_7cde2e42ea3334ba0216e4e3161"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agenda_item" RENAME COLUMN "completedByToken" TO "resolvedByToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "agenda_item" ADD CONSTRAINT "FK_d9b40b434500995f33f89f8551d" FOREIGN KEY ("resolvedByToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
