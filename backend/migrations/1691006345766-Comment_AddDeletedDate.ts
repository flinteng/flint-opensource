import { MigrationInterface, QueryRunner } from 'typeorm';

export class CommentAddDeletedDate1691006345766 implements MigrationInterface {
  name = 'CommentAddDeletedDate1691006345766';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "comment" ADD "deletedDate" TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "comment" DROP COLUMN "deletedDate"`);
  }
}
