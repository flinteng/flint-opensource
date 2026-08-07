import { MigrationInterface, QueryRunner } from 'typeorm';

export class ActionItemAddPosition1714762150342 implements MigrationInterface {
  name = 'ActionItemAddPosition1714762150342';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "action_item" ADD "position" integer`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "action_item" DROP COLUMN "position"`);
  }
}
