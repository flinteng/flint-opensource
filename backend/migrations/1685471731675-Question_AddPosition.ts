import { MigrationInterface, QueryRunner } from 'typeorm';

export class QuestionAddPosition1685471731675 implements MigrationInterface {
  name = 'QuestionAddPosition1685471731675';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "question" ADD "position" integer NOT NULL DEFAULT '0'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "question" DROP COLUMN "position"`);
  }
}
