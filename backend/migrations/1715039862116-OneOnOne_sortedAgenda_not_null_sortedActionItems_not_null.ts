import { MigrationInterface, QueryRunner } from 'typeorm';

export class OneOnOneSortedAgendaNotNullSortedActionItemsNotNull1715039862116
  implements MigrationInterface
{
  name = 'OneOnOneSortedAgendaNotNullSortedActionItemsNotNull1715039862116';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "one_on_one" SET "sortedAgenda" = '{}', "sortedActionItems" = '{}'`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" ALTER COLUMN "sortedAgenda" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" ALTER COLUMN "sortedAgenda" SET DEFAULT '{}'`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" ALTER COLUMN "sortedActionItems" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one" ALTER COLUMN "sortedActionItems" SET DEFAULT '{}'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // can not be safely reversed.
  }
}
