import { MigrationInterface, QueryRunner } from 'typeorm';

export class AgendaItemAddPosition1714593644317 implements MigrationInterface {
  name = 'AgendaItemAddPosition1714593644317';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "agenda_item" ADD "position" integer`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "agenda_item" DROP COLUMN "position"`);
  }
}
