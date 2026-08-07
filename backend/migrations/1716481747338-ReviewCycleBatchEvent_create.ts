import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReviewCycleBatchEventCreate1716481747338
  implements MigrationInterface
{
  name = 'ReviewCycleBatchEventCreate1716481747338';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "review_cycle_batch_event" ("token" character varying NOT NULL, "organizationToken" character varying NOT NULL, "reviewCycleToken" character varying NOT NULL, "events" character varying array NOT NULL, "scheduledEventToken" character varying NOT NULL, CONSTRAINT "REL_b194a6d50b076b52c37a07a31e" UNIQUE ("scheduledEventToken"), CONSTRAINT "PK_17ff5e8653e32617dbb285750d0" PRIMARY KEY ("token"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle_batch_event" ADD CONSTRAINT "fk_review_cycle_batch_event_organizationToken" FOREIGN KEY ("organizationToken") REFERENCES "organization"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle_batch_event" ADD CONSTRAINT "fk_review_cycle_batch_event_reviewCycleToken" FOREIGN KEY ("reviewCycleToken") REFERENCES "review_cycle"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle_batch_event" ADD CONSTRAINT "FK_b194a6d50b076b52c37a07a31e1" FOREIGN KEY ("scheduledEventToken") REFERENCES "scheduled_event"("token") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle_batch_event" DROP CONSTRAINT "FK_b194a6d50b076b52c37a07a31e1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle_batch_event" DROP CONSTRAINT "fk_review_cycle_batch_event_reviewCycleToken"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle_batch_event" DROP CONSTRAINT "fk_review_cycle_batch_event_organizationToken"`,
    );
    await queryRunner.query(`DROP TABLE "review_cycle_batch_event"`);
  }
}
