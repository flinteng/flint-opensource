import { MigrationInterface, QueryRunner } from 'typeorm';

export class QuestionDirections1740883975781 implements MigrationInterface {
  name = 'QuestionDirections1740883975781';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "question" ADD "displayDirection" character varying NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "question" ADD "favorabilityDirection" character varying NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "question" DROP COLUMN "favorabilityDirection"`,
    );
    await queryRunner.query(
      `ALTER TABLE "question" DROP COLUMN "displayDirection"`,
    );
  }
}
