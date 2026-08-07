import { MigrationInterface, QueryRunner } from 'typeorm';

export class DropQuestions1693586021711 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "question_rating"`);
    await queryRunner.query(`DROP TABLE "question"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // not safely reversible.
  }
}
