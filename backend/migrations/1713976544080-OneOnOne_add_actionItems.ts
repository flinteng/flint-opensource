import { MigrationInterface, QueryRunner } from 'typeorm';

export class OneOnOneAddActionItems1713976544080 implements MigrationInterface {
  name = 'OneOnOneAddActionItems1713976544080';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "one_on_one_action_items_action_item" ("oneOnOneToken" character varying NOT NULL, "actionItemToken" character varying NOT NULL, CONSTRAINT "PK_af190af98250305fb7ee000819b" PRIMARY KEY ("oneOnOneToken", "actionItemToken"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_f155167fe5e0ebbdb02a9046e8" ON "one_on_one_action_items_action_item" ("oneOnOneToken") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_6b4977fc3a53abd132028f13a7" ON "one_on_one_action_items_action_item" ("actionItemToken") `,
    );

    await queryRunner.query(
      `ALTER TABLE "one_on_one_action_items_action_item" ADD CONSTRAINT "FK_f155167fe5e0ebbdb02a9046e8e" FOREIGN KEY ("oneOnOneToken") REFERENCES "one_on_one"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one_action_items_action_item" ADD CONSTRAINT "FK_6b4977fc3a53abd132028f13a7d" FOREIGN KEY ("actionItemToken") REFERENCES "action_item"("token") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "one_on_one_action_items_action_item" DROP CONSTRAINT "FK_6b4977fc3a53abd132028f13a7d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "one_on_one_action_items_action_item" DROP CONSTRAINT "FK_f155167fe5e0ebbdb02a9046e8e"`,
    );

    await queryRunner.query(
      `DROP INDEX "public"."IDX_6b4977fc3a53abd132028f13a7"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_f155167fe5e0ebbdb02a9046e8"`,
    );
    await queryRunner.query(`DROP TABLE "one_on_one_action_items_action_item"`);
  }
}
