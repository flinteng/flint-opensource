import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReviewCycleAddParticipants1702830224099
  implements MigrationInterface
{
  name = 'ReviewCycleAddParticipants1702830224099';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "review_cycle_participants_user" ("reviewCycleToken" character varying NOT NULL, "userToken" character varying NOT NULL, CONSTRAINT "PK_5b28ce884a46b7c281e70ddb6e9" PRIMARY KEY ("reviewCycleToken", "userToken"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_9641f9b8621fb1a02878d18383" ON "review_cycle_participants_user" ("reviewCycleToken") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ef10360eb5116e075ce85ce1c2" ON "review_cycle_participants_user" ("userToken") `,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle_participants_user" ADD CONSTRAINT "FK_9641f9b8621fb1a02878d183834" FOREIGN KEY ("reviewCycleToken") REFERENCES "review_cycle"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle_participants_user" ADD CONSTRAINT "FK_ef10360eb5116e075ce85ce1c27" FOREIGN KEY ("userToken") REFERENCES "user"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "review_cycle_participants_user" DROP CONSTRAINT "FK_ef10360eb5116e075ce85ce1c27"`,
    );
    await queryRunner.query(
      `ALTER TABLE "review_cycle_participants_user" DROP CONSTRAINT "FK_9641f9b8621fb1a02878d183834"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_ef10360eb5116e075ce85ce1c2"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_9641f9b8621fb1a02878d18383"`,
    );
    await queryRunner.query(`DROP TABLE "review_cycle_participants_user"`);
  }
}
