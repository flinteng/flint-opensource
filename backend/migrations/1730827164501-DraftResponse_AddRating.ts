import { MigrationInterface, QueryRunner } from 'typeorm';

export class DraftResponseAddRating1730827164501 implements MigrationInterface {
  name = 'DraftResponseAddRating1730827164501';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "draft_response" ADD "rating" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "draft_response" ALTER COLUMN "questionToken" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "draft_response" ALTER COLUMN "text" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "draft_response" ALTER COLUMN "text" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "draft_response" ALTER COLUMN "questionToken" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "draft_response" DROP COLUMN "rating"`,
    );
  }
}
