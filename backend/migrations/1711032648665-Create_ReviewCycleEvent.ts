import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateReviewCycleEvent1711032648665 implements MigrationInterface {
  name = 'CreateReviewCycleEvent1711032648665';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "review_cycle_event" ("token" character varying NOT NULL, "organizationToken" character varying NOT NULL, "type" character varying NOT NULL, "reviewCycleToken" character varying, "eventToken" character varying, CONSTRAINT "REL_a98f3302c6924ed3c6f9dfae0f" UNIQUE ("eventToken"), CONSTRAINT "PK_f1b52ad0372449f96f5aedc3a58" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle_event" ADD CONSTRAINT "fk_review_cycle_event_organizationToken" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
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
      `ALTER TABLE "review_cycle_event" DROP CONSTRAINT "fk_review_cycle_event_organizationToken"`,
    );
    await queryRunner.query(`DROP TABLE "review_cycle_event"`);
  }
}
