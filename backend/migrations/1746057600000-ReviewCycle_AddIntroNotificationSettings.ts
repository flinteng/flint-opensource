import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReviewCycleAddIntroNotificationSettings1746057600000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "introNotificationEnabled" boolean NOT NULL DEFAULT true`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "peerReviewInIntro" boolean NOT NULL DEFAULT true`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "upwardReviewInIntro" boolean NOT NULL DEFAULT true`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "selfReflectionInIntro" boolean NOT NULL DEFAULT true`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" ADD "managerReflectionInIntro" boolean NOT NULL DEFAULT true`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "managerReflectionInIntro"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "selfReflectionInIntro"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "upwardReviewInIntro"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "peerReviewInIntro"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle" DROP COLUMN "introNotificationEnabled"`,
    );
  }
}
