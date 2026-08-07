import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReviewCycleEventAddUnqReviewCycleEventReviewCycleTokenType1711034247330
  implements MigrationInterface
{
  name =
    'ReviewCycleEventAddUnqReviewCycleEventReviewCycleTokenType1711034247330';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle_event" DROP CONSTRAINT "fk_review_cycle_event_reviewCycleToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle_event" DROP CONSTRAINT "FK_a98f3302c6924ed3c6f9dfae0fb"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle_event" ALTER COLUMN "reviewCycleToken" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle_event" ALTER COLUMN "eventToken" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle_event" ADD CONSTRAINT "unq_review_cycle_event_reviewCycleToken_type" UNIQUE ("reviewCycleToken", "type")`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle_event" ADD CONSTRAINT "fk_review_cycle_event_reviewCycleToken" FOREIGN KEY ("reviewCycleToken") REFERENCES "review_cycle"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle_event" ADD CONSTRAINT "FK_a98f3302c6924ed3c6f9dfae0fb" FOREIGN KEY ("eventToken") REFERENCES "scheduled_event"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle_event" DROP CONSTRAINT "FK_a98f3302c6924ed3c6f9dfae0fb"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle_event" DROP CONSTRAINT "fk_review_cycle_event_reviewCycleToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle_event" DROP CONSTRAINT "unq_review_cycle_event_reviewCycleToken_type"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle_event" ALTER COLUMN "eventToken" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle_event" ALTER COLUMN "reviewCycleToken" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle_event" ADD CONSTRAINT "FK_a98f3302c6924ed3c6f9dfae0fb" FOREIGN KEY ("eventToken") REFERENCES "scheduled_event"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle_event" ADD CONSTRAINT "fk_review_cycle_event_reviewCycleToken" FOREIGN KEY ("reviewCycleToken") REFERENCES "review_cycle"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
