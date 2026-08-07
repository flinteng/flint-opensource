import { MigrationInterface, QueryRunner } from 'typeorm';

export class AgendaItemDefaultCompletedByToken1715622347699
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "agenda_item" SET "completedByToken" = "createdByToken" WHERE "completedDate" IS NOT NULL AND "completedByToken" IS NULL`,
    );
    await queryRunner.query(
      `UPDATE "action_item" SET "completedByToken" = "createdByToken" WHERE "completedDate" IS NOT NULL AND "completedByToken" IS NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {}
}
