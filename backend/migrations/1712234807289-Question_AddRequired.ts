import { MigrationInterface, QueryRunner } from 'typeorm';

export class QuestionAddRequired1712234807289 implements MigrationInterface {
  name = 'QuestionAddRequired1712234807289';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "question" ADD "required" boolean NOT NULL DEFAULT false`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "question" DROP COLUMN "required"`);
  }
}
