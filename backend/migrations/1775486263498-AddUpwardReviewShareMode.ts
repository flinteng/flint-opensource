import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUpwardReviewShareMode1775486263498
  implements MigrationInterface
{
  name = 'AddUpwardReviewShareMode1775486263498';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "upwardReviewShareMode" character varying NOT NULL DEFAULT 'NOT_SHARED'`,
    );
    await queryRunner.query(
      `ALTER TABLE "upward_review" ADD "shareMode" character varying NOT NULL DEFAULT 'NOT_SHARED'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "upward_review" DROP COLUMN "shareMode"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "upwardReviewShareMode"`,
    );
  }
}
