import { MigrationInterface, QueryRunner } from 'typeorm';

export class CommentAddAuthor1716415806601 implements MigrationInterface {
  name = 'CommentAddAuthor1716415806601';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "comment" ADD CONSTRAINT "FK_f89494e39f41159717acf750c95" FOREIGN KEY ("authorToken") REFERENCES "user"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "comment" DROP CONSTRAINT "FK_f89494e39f41159717acf750c95"`,
    );
  }
}
