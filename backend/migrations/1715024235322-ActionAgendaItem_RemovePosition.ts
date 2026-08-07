import { MigrationInterface, QueryRunner } from 'typeorm';

export class ActionAgendaItemRemovePosition1715024235322
  implements MigrationInterface
{
  name = 'ActionAgendaItemRemovePosition1715024235322';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "action_item" DROP COLUMN "position"`);
    await queryRunner.query(`ALTER TABLE "agenda_item" DROP COLUMN "position"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "agenda_item" ADD "position" integer`);
    await queryRunner.query(`ALTER TABLE "action_item" ADD "position" integer`);
  }
}
